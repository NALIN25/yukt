import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { recipientId, type, message, contractId, phone, email } = await req.json()

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // 1. Save in-app notification
    await supabase.from('notifications').insert({
      recipient_id: recipientId,
      type,
      message,
      channel: 'in_app',
      contract_id: contractId || null,
      status: 'sent',
      sent_at: new Date().toISOString(),
    })

    // 2. WhatsApp via CallMeBot (free API)
    if (phone && Deno.env.get('CALLMEBOT_API_KEY')) {
      const encodedMsg = encodeURIComponent(message)
      const waUrl = `https://api.callmebot.com/whatsapp.php?phone=${phone}&text=${encodedMsg}&apikey=${Deno.env.get('CALLMEBOT_API_KEY')}`
      await fetch(waUrl).catch(() => {}) // fire-and-forget
      await supabase.from('notifications').insert({
        recipient_id: recipientId, type, message,
        channel: 'whatsapp', contract_id: contractId || null,
        status: 'sent', sent_at: new Date().toISOString(),
      })
    }

    // 3. Email via Resend (optional)
    if (email && Deno.env.get('RESEND_API_KEY')) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: 'Yukt <notifications@yukt.app>',
          to: [email],
          subject: `Yukt: ${type.replace(/_/g, ' ')}`,
          html: `<p>${message}</p><br><a href="https://yukt.app/dashboard">Open Dashboard →</a>`,
        }),
      }).catch(() => {})
    }

    return new Response(JSON.stringify({ success: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }
})
