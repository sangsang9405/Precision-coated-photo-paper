/**
 * Cloudflare Pages Function: POST /api/inquiry
 * 1. Dynamically reads configured receiving Email (inquiry_email) & WhatsApp (whatsapp_number) from Feishu SiteConfig table (with env fallback).
 * 2. Writes inquiry into Feishu Bitable Inquiries table.
 * 3. Sends real-time Feishu Group Bot alert card (if FEISHU_WEBHOOK_URL is set).
 * 4. Sends formatted B2B inquiry email to configured inquiry_email via Resend (if RESEND_API_KEY is set).
 * 5. Pushes inquiry via Meta WhatsApp Cloud API (if WHATSAPP_CLOUD_TOKEN is set) AND returns a pre-filled wa.me direct link to configured whatsapp_number.
 */

function normText(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v.trim();
  if (Array.isArray(v)) return v.map((x) => (typeof x === 'string' ? x : x?.text || '')).join('').trim();
  if (typeof v === 'object' && 'text' in v) return String(v.text).trim();
  return String(v).trim();
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function getFeishuToken(env) {
  if (!env.FEISHU_APP_ID || !env.FEISHU_APP_SECRET) return null;
  const res = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      app_id: env.FEISHU_APP_ID,
      app_secret: env.FEISHU_APP_SECRET
    })
  });
  const json = await res.json();
  return json.code === 0 ? json.tenant_access_token : null;
}

async function fetchLiveRoutingConfig(token, env) {
  const out = {
    inquiry_email: (env.INQUIRY_TO_EMAIL || '').trim(),
    whatsapp_number: (env.WHATSAPP_FALLBACK_NUMBER || '').replace(/[^\d]/g, '')
  };
  if (!token || !env.FEISHU_BITABLE_APP_TOKEN || !env.FEISHU_TABLE_SITE_CONFIG) return out;
  try {
    const res = await fetch(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${env.FEISHU_BITABLE_APP_TOKEN}/tables/${env.FEISHU_TABLE_SITE_CONFIG}/records?page_size=200`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const json = await res.json();
    if (json.code !== 0) return out;
    for (const item of json.data?.items || []) {
      const k = normText(item.fields?.key);
      const val = normText(item.fields?.value_en || item.fields?.value_zh);
      if (k === 'inquiry_email' && val.includes('@')) out.inquiry_email = val;
      if (k === 'whatsapp_number') {
        const digits = val.replace(/[^\d]/g, '');
        if (digits) out.whatsapp_number = digits;
      }
    }
  } catch {
    // Fallback silently to env vars
  }
  return out;
}

async function writeFeishuInquiry(token, env, rec) {
  if (!token || !env.FEISHU_BITABLE_APP_TOKEN || !env.FEISHU_TABLE_INQUIRIES) return { skipped: true };
  const res = await fetch(
    `https://open.feishu.cn/open-apis/bitable/v1/apps/${env.FEISHU_BITABLE_APP_TOKEN}/tables/${env.FEISHU_TABLE_INQUIRIES}/records`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=utf-8'
      },
      body: JSON.stringify({
        fields: {
          submitted_at: rec.submitted_at,
          status: '新询盘',
          name: rec.name,
          company: rec.company,
          email: rec.email,
          country_port: rec.country_port,
          whatsapp: rec.whatsapp,
          volume: rec.volume,
          message: rec.message,
          source_page: rec.source_page,
          routed_email: rec.routed_email,
          routed_whatsapp: rec.routed_whatsapp
        }
      })
    }
  );
  const json = await res.json();
  return { ok: json.code === 0, msg: json.msg };
}

async function sendFeishuGroupWebhook(env, rec) {
  if (!env.FEISHU_WEBHOOK_URL) return { skipped: true };
  const card = {
    msg_type: 'interactive',
    card: {
      header: {
        title: { tag: 'plain_text', content: '📩 海宁骐盛官网新外贸询盘' },
        template: 'blue'
      },
      elements: [
        {
          tag: 'div',
          text: {
            tag: 'lark_md',
            content: [
              `**客户姓名：** ${rec.name}`,
              `**公司名称：** ${rec.company}`,
              `**企业邮箱：** ${rec.email}`,
              `**目的国/港口：** ${rec.country_port}`,
              `**客户 WhatsApp：** ${rec.whatsapp || '未填写'}`,
              `**采购量级：** ${rec.volume}`,
              `**来源页面：** ${rec.source_page}`,
              `**询盘内容：**\n${rec.message}`
            ].join('\n')
          }
        }
      ]
    }
  };
  const res = await fetch(env.FEISHU_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(card)
  });
  return { ok: res.ok };
}

async function sendResendEmail(env, rec) {
  if (!env.RESEND_API_KEY || !rec.routed_email || !rec.routed_email.includes('@')) {
    return { skipped: true };
  }
  const from = env.RESEND_FROM_EMAIL || 'Haining Qisheng Website <onboarding@resend.dev>';
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;color:#111820;border:1px solid #dce1e7;padding:24px;">
      <div style="border-left:4px solid #00509e;padding-left:12px;margin-bottom:20px;">
        <h2 style="margin:0;font-size:18px;">New B2B Wholesale Inquiry — Haining Qisheng</h2>
        <div style="font-size:12px;color:#7c8796;margin-top:4px;">Submitted at ${escapeHtml(rec.submitted_at)} · Source: ${escapeHtml(rec.source_page)}</div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr><td style="padding:8px 0;color:#7c8796;width:150px;border-bottom:1px solid #eaedf1;">Buyer Name</td><td style="padding:8px 0;border-bottom:1px solid #eaedf1;"><strong>${escapeHtml(rec.name)}</strong></td></tr>
        <tr><td style="padding:8px 0;color:#7c8796;border-bottom:1px solid #eaedf1;">Company</td><td style="padding:8px 0;border-bottom:1px solid #eaedf1;">${escapeHtml(rec.company)}</td></tr>
        <tr><td style="padding:8px 0;color:#7c8796;border-bottom:1px solid #eaedf1;">Business Email</td><td style="padding:8px 0;border-bottom:1px solid #eaedf1;"><a href="mailto:${escapeHtml(rec.email)}">${escapeHtml(rec.email)}</a></td></tr>
        <tr><td style="padding:8px 0;color:#7c8796;border-bottom:1px solid #eaedf1;">Country / Port</td><td style="padding:8px 0;border-bottom:1px solid #eaedf1;">${escapeHtml(rec.country_port)}</td></tr>
        <tr><td style="padding:8px 0;color:#7c8796;border-bottom:1px solid #eaedf1;">WhatsApp / Tel</td><td style="padding:8px 0;border-bottom:1px solid #eaedf1;">${escapeHtml(rec.whatsapp || '-')}</td></tr>
        <tr><td style="padding:8px 0;color:#7c8796;border-bottom:1px solid #eaedf1;">Order Volume</td><td style="padding:8px 0;border-bottom:1px solid #eaedf1;">${escapeHtml(rec.volume)}</td></tr>
      </table>
      <div style="margin-top:18px;padding:14px;background:#f3f5f7;border:1px solid #dce1e7;">
        <div style="font-size:11px;text-transform:uppercase;color:#7c8796;margin-bottom:6px;">Inquiry Details</div>
        <div style="white-space:pre-wrap;line-height:1.6;">${escapeHtml(rec.message)}</div>
      </div>
      <p style="margin-top:16px;font-size:12px;color:#7c8796;">Tip: Click "Reply" directly in your email client to respond to ${escapeHtml(rec.email)}.</p>
    </div>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from,
      to: [rec.routed_email],
      reply_to: rec.email,
      subject: `[Website Inquiry] ${rec.company} (${rec.country_port}) — ${rec.volume}`,
      html
    })
  });
  return { ok: res.ok, status: res.status };
}

async function sendWhatsAppCloudPush(env, rec) {
  if (!env.WHATSAPP_CLOUD_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID || !rec.routed_whatsapp) {
    return { skipped: true };
  }
  const textBody = [
    '📩 New Website Inquiry (Haining Qisheng)',
    `Name: ${rec.name}`,
    `Company: ${rec.company}`,
    `Email: ${rec.email}`,
    `Country/Port: ${rec.country_port}`,
    `Buyer WhatsApp: ${rec.whatsapp || '-'}`,
    `Volume: ${rec.volume}`,
    `Message: ${rec.message}`
  ].join('\n');

  const payload = env.WHATSAPP_TEMPLATE_NAME
    ? {
        messaging_product: 'whatsapp',
        to: rec.routed_whatsapp,
        type: 'template',
        template: {
          name: env.WHATSAPP_TEMPLATE_NAME,
          language: { code: 'en' },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: `${rec.name} / ${rec.company}`.slice(0, 120) },
                { type: 'text', text: `${rec.email} | ${rec.country_port}`.slice(0, 120) },
                { type: 'text', text: rec.message.slice(0, 500) }
              ]
            }
          ]
        }
      }
    : {
        messaging_product: 'whatsapp',
        to: rec.routed_whatsapp,
        type: 'text',
        text: { body: textBody.slice(0, 4000) }
      };

  const res = await fetch(
    `https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.WHATSAPP_CLOUD_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    }
  );
  return { ok: res.ok, status: res.status };
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  };

  try {
    const body = await request.json();
    const name = String(body.name || '').trim();
    const company = String(body.company || '').trim();
    const email = String(body.email || '').trim();
    const country_port = String(body.country_port || '').trim();
    const whatsapp = String(body.whatsapp || '').trim();
    const volume = String(body.volume || 'Wholesale / Sample Inquiry').trim();
    const message = String(body.message || '').trim();
    const source_page = String(body.source_page || '/').trim();

    if (!message || (!email && body.channel !== 'whatsapp_direct')) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing required fields' }), { status: 400, headers });
    }

    const token = await getFeishuToken(env);
    const routing = await fetchLiveRoutingConfig(token, env);

    const record = {
      submitted_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
      name: name || '(Direct WhatsApp)',
      company: company || '-',
      email: email || '-',
      country_port: country_port || '-',
      whatsapp,
      volume,
      message,
      source_page,
      routed_email: routing.inquiry_email || '(Configure inquiry_email in Feishu)',
      routed_whatsapp: routing.whatsapp_number || ''
    };

    const [feishuDb, feishuBot, emailRes, waCloudRes] = await Promise.all([
      writeFeishuInquiry(token, env, record),
      sendFeishuGroupWebhook(env, record),
      sendResendEmail(env, record),
      sendWhatsAppCloudPush(env, record)
    ]);

    const waText = [
      '[Haining Qisheng Website Inquiry]',
      `Name: ${record.name}`,
      `Company: ${record.company}`,
      `Country/Port: ${record.country_port}`,
      `Email: ${record.email}`,
      `Volume: ${record.volume}`,
      `Details: ${record.message}`
    ].join('\n');

    const whatsappUrl = record.routed_whatsapp
      ? `https://wa.me/${record.routed_whatsapp}?text=${encodeURIComponent(waText)}`
      : null;

    return new Response(
      JSON.stringify({
        ok: true,
        routedEmail: record.routed_email,
        whatsappUrl,
        channels: { feishuDb, feishuBot, emailRes, waCloudRes }
      }),
      { status: 200, headers }
    );
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: err.message || 'Server error' }), {
      status: 500,
      headers
    });
  }
}
