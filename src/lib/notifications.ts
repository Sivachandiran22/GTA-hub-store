import { BRAND } from '@/lib/brand';
import prisma from './db';
import { getUsdRates } from '@/lib/rates';

/**
 * Sends a notification to Discord (via Webhook) and Telegram (via Bot API)
 * when a new manual payment order is placed or updated.
 *
 * @param orderId The UUID of the order
 * @param isUpdate Whether this is a payment TxID reference update by the client
 */
export async function sendOrderNotification(orderId: string, isUpdate: boolean = false) {
  try {
    // Diagnostic logs to check environment variables presence on Vercel
    console.log(`[Diagnostic] sendOrderNotification triggered. Order ID: ${orderId}, isUpdate: ${isUpdate}`);
    console.log(`[Diagnostic] DISCORD_WEBHOOK_URL configured:`, !!process.env.DISCORD_WEBHOOK_URL);
    console.log(`[Diagnostic] TELEGRAM_BOT_TOKEN configured:`, !!process.env.TELEGRAM_BOT_TOKEN);
    console.log(`[Diagnostic] TELEGRAM_CHAT_ID:`, process.env.TELEGRAM_CHAT_ID || 'undefined');
    // 1. Fetch order details from the database along with user profile
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: {
          select: { fullName: true, email: true }
        }
      }
    });

    if (!order) {
      console.warn(`[Notification Warning] Order not found for ID: ${orderId}`);
      return;
    }

    const orderNumber = order.orderNumber;
    const customerName = order.user?.fullName || 'Anonymous Customer';
    const customerEmail = order.user?.email || 'No Email';
    const amountUSD = order.netAmount.toFixed(2);
    const rates = await getUsdRates();
    const amountINR = Math.round(order.netAmount * rates.INR).toLocaleString('en-IN');
    const method = order.paymentMethod;
    const refId = order.paymentIntentId || 'None';

    const title = isUpdate
      ? `🔄 Order Reference Updated (#${orderNumber})`
      : `🚨 New Order Request Awaiting Approval (#${orderNumber})`;

    // 2. Discord Webhook Notification
    const discordWebhookUrl = process.env.DISCORD_WEBHOOK_URL;
    if (discordWebhookUrl && discordWebhookUrl.startsWith('http')) {
      const discordPayload = {
        username: `${BRAND.name} Bot`,
        embeds: [
          {
            title: title,
            color: isUpdate ? 3447003 : 16753920, // Blue for updates, Orange for new orders
            fields: [
              { name: "Order Number", value: `#${orderNumber}`, inline: true },
              { name: "Net Amount", value: `$${amountUSD} USD (approx. ₹${amountINR})`, inline: true },
              { name: "Payment Method", value: method, inline: true },
              { name: "Customer Details", value: `👤 **Name:** ${customerName}\n📧 **Email:** ${customerEmail}`, inline: false },
              { name: "UTR / Transaction Reference", value: `\`${refId}\``, inline: false }
            ],
            footer: {
              text: `${BRAND.name} System Console`
            },
            timestamp: new Date().toISOString()
          }
        ]
      };

      await fetch(discordWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(discordPayload)
      })
      .then(res => {
        if (!res.ok) console.error(`Discord Webhook responded with status: ${res.status}`);
      })
      .catch(err => console.error('Error triggering Discord Webhook:', err));
    }

    // 3. Telegram Bot Notification
    const telegramBotToken = process.env.TELEGRAM_BOT_TOKEN;
    const telegramChatIdSetting = process.env.TELEGRAM_CHAT_ID;
    if (telegramBotToken && telegramChatIdSetting && telegramChatIdSetting.trim()) {
      const chatIds = telegramChatIdSetting.split(',').map(id => id.trim()).filter(Boolean);
      const messageText = 
        `*${isUpdate ? '🔄 ORDER REFERENCE UPDATED' : '🚨 NEW ORDER REQUEST'}*\n\n` +
        `• *Order Number*: #${orderNumber}\n` +
        `• *Customer*: ${customerName} (${customerEmail})\n` +
        `• *Net Amount*: $${amountUSD} USD (approx. ₹${amountINR})\n` +
        `• *Method*: ${method}\n` +
        `• *Reference ID / UTR*: \`${refId}\`\n\n` +
        `👉 _Please log in to the admin panel to review and approve/deny this order._`;

      const telegramUrl = `https://api.telegram.org/bot${telegramBotToken}/sendMessage`;
      
      await Promise.all(
        chatIds.map(chatId =>
          fetch(telegramUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              text: messageText,
              parse_mode: 'Markdown'
            })
          })
          .then(async (res) => {
            if (!res.ok) {
              const errText = await res.text();
              console.error(`Telegram API responded with status: ${res.status} for Chat ID ${chatId}, response: ${errText}`);
            }
          })
          .catch(err => console.error(`Error triggering Telegram Bot for Chat ID ${chatId}:`, err))
        )
      );
    }
  } catch (err) {
    console.error('CRITICAL: Failed to dispatch order notification:', err);
  }
}

/**
 * Sends a short plain-text alert to the admin Discord webhook and Telegram chats.
 * Used for custom order requests. Never throws.
 */
export async function notifyAdmins(title: string, lines: string[]) {
  const text = `${title}\n\n${lines.join('\n')}`;
  const jobs: Promise<unknown>[] = [];

  const discordWebhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (discordWebhookUrl && discordWebhookUrl.startsWith('http')) {
    jobs.push(
      fetch(discordWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: `${BRAND.name} Bot`, content: text.slice(0, 1900) }),
      }).catch((err) => console.error('Discord notify failed:', err))
    );
  }

  const telegramBotToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatIds = (process.env.TELEGRAM_CHAT_ID || '').split(',').map((id) => id.trim()).filter(Boolean);
  if (telegramBotToken) {
    for (const chatId of chatIds) {
      jobs.push(
        fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: chatId, text: text.slice(0, 4000) }),
        }).catch((err) => console.error('Telegram notify failed:', err))
      );
    }
  }

  await Promise.all(jobs);
}
