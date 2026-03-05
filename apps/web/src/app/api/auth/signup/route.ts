import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createUser } from '@/lib/auth'
import { Resend } from 'resend'

const signupSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2).max(100),
  password: z.string().min(8).max(128),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = signupSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { user, workspace, apiKey } = await createUser(parsed.data)

    // Send welcome email (lazy Resend init)
    const resend = new Resend(process.env['RESEND_API_KEY'])
    const fromEmail = process.env['RESEND_FROM_EMAIL'] ?? 'noreply@chartkit.threestack.io'
    await resend.emails.send({
      from: fromEmail,
      to: user.email,
      subject: 'Welcome to ChartKit ⚡',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; background: #0f172a; color: #e2e8f0; border-radius: 12px;">
          <h1 style="color: #6366f1; margin: 0 0 16px;">Welcome to ChartKit ⚡</h1>
          <p>Hi ${user.name},</p>
          <p>Your account is ready! Here's your API key to get started:</p>
          <div style="background: #1e293b; padding: 16px; border-radius: 8px; font-family: monospace; word-break: break-all; color: #a5f3fc;">
            ${apiKey}
          </div>
          <p style="color: #94a3b8; font-size: 14px; margin-top: 8px;">⚠️ Save this key — it won't be shown again.</p>
          <p>Start generating charts with a simple POST request:</p>
          <pre style="background: #1e293b; padding: 16px; border-radius: 8px; overflow-x: auto; color: #a5f3fc; font-size: 12px;">curl -X POST https://chartkit.threestack.io/api/v1/charts \\
  -H "X-API-Key: ${apiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"type":"bar","data":{"labels":["A","B","C"],"datasets":[{"data":[10,20,30]}]}}'</pre>
          <p>Free plan: 50 charts/month. <a href="https://chartkit.threestack.io/dashboard/billing" style="color: #6366f1;">Upgrade to Pro</a> for 5,000/month.</p>
          <p style="color: #64748b; font-size: 12px; margin-top: 32px;">— The ChartKit Team</p>
        </div>
      `,
    }).catch(() => {
      // Non-fatal — user still gets created
    })

    return NextResponse.json({
      success: true,
      user: { id: user.id, email: user.email, name: user.name },
      workspaceId: workspace.id,
      message: 'Account created. Check your email for your API key.',
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error'
    const status = message === 'Email already in use' ? 409 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
