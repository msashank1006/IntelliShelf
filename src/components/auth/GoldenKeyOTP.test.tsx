import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { GoldenKeyOTP } from './GoldenKeyOTP'

describe('GoldenKeyOTP', () => {
  it('renders the original 6 key teeth, metallic gold stops, and visual connectors', () => {
    const { container } = render(
      <GoldenKeyOTP
        email="student@college.edu"
        initialCooldownSeconds={0}
        onVerify={vi.fn(async () => ({ ok: true }))}
        onResend={vi.fn(async () => ({ ok: true }))}
        onSuccessRedirect={vi.fn()}
      />,
    )

    // Preserves the 6 key teeth and vertical dashed connectors from download(1).svg
    for (let i = 0; i < 6; i += 1) {
      expect(container.querySelector(`[data-tooth-index="${i}"]`)).toHaveAttribute(
        'data-forged',
        'false',
      )
      expect(container.querySelector(`[data-connector-index="${i}"]`)).toBeInTheDocument()
    }

    // Preserves original metallic gold gradient stops
    const keySvg = container.querySelector('svg[viewBox="0 0 300 100"]')
    expect(keySvg).not.toBeNull()
    const svgHtml = keySvg?.innerHTML ?? ''
    expect(svgHtml).toMatch(/#FFF2AC/i)
    expect(svgHtml).toMatch(/#D9AD48/i)
    expect(svgHtml).toMatch(/#A77823/i)
    expect(svgHtml).toMatch(/#E9C76D/i)
    expect(svgHtml).toMatch(/#8C621E/i)
  })

  it('animates individual teeth on digit entry, reverses on delete, and supports auto-focus', () => {
    const { container } = render(
      <GoldenKeyOTP
        email="student@college.edu"
        initialCooldownSeconds={0}
        onVerify={vi.fn(async () => ({ ok: true }))}
        onResend={vi.fn(async () => ({ ok: true }))}
        onSuccessRedirect={vi.fn()}
      />,
    )

    const digit1 = screen.getByLabelText('Verification digit 1 of 6') as HTMLInputElement
    const digit2 = screen.getByLabelText('Verification digit 2 of 6') as HTMLInputElement

    fireEvent.change(digit1, { target: { value: '7' } })
    expect(document.activeElement).toBe(digit2)
    expect(container.querySelector('[data-tooth-index="0"]')).toHaveAttribute('data-forged', 'true')
    expect(container.querySelector('[data-tooth-index="1"]')).toHaveAttribute(
      'data-forged',
      'false',
    )

    fireEvent.change(digit2, { target: { value: '3' } })
    expect(container.querySelector('[data-tooth-index="1"]')).toHaveAttribute('data-forged', 'true')

    // Deleting digit 2 reverses tooth 2 cleanly back to un-forged
    fireEvent.keyDown(digit2, { key: 'Backspace' })
    expect(digit2.value).toBe('')
    expect(container.querySelector('[data-tooth-index="1"]')).toHaveAttribute(
      'data-forged',
      'false',
    )

    // Pressing backspace on empty digit 2 navigates back to digit 1 and clears it
    fireEvent.keyDown(digit2, { key: 'Backspace' })
    expect(document.activeElement).toBe(digit1)
    expect(digit1.value).toBe('')
    expect(container.querySelector('[data-tooth-index="0"]')).toHaveAttribute(
      'data-forged',
      'false',
    )
  })

  it('only triggers unlock animation after resolved server verification and rejects invalid OTPs with shake state', async () => {
    let resolveServer!: (value: { ok: boolean; error?: string }) => void
    const onVerify = vi.fn(
      () =>
        new Promise<{ ok: boolean; error?: string }>((resolve) => {
          resolveServer = resolve
        }),
    )
    const onSuccessRedirect = vi.fn()

    const { container } = render(
      <GoldenKeyOTP
        email="student@college.edu"
        initialCooldownSeconds={0}
        onVerify={onVerify}
        onResend={vi.fn(async () => ({ ok: true }))}
        onSuccessRedirect={onSuccessRedirect}
      />,
    )

    const stage = container.firstElementChild as HTMLElement
    const digit1 = screen.getByLabelText('Verification digit 1 of 6')

    fireEvent.paste(digit1, {
      clipboardData: { getData: () => '918273' },
    })

    // During in-flight server check, phase is verifying — never unlocked early
    await waitFor(() => {
      expect(stage).toHaveAttribute('data-phase', 'verifying')
    })
    expect(screen.queryByText(/Email verified/i)).not.toBeInTheDocument()

    // Incorrect OTP enters error + shake state without redirecting
    await act(async () => {
      resolveServer({ ok: false, error: 'Incorrect verification code' })
    })
    expect(stage).toHaveAttribute('data-phase', 'error')
    expect(screen.getByRole('alert')).toHaveTextContent(/Incorrect verification code/i)
    expect(onSuccessRedirect).not.toHaveBeenCalled()

    // Re-submit valid OTP -> unlocks strictly after server returns ok: true
    onVerify.mockResolvedValueOnce({ ok: true })
    fireEvent.click(screen.getByRole('button', { name: /Verify & Unlock Account/i }))

    await waitFor(() => {
      expect(stage).toHaveAttribute('data-phase', 'success')
    })
    expect(
      screen.getByText(/Email verified! Unlocking your IntelliShelf portal/i),
    ).toBeInTheDocument()
  })

  it('displays resend cooldown and handles rate-limit feedback cleanly', async () => {
    const onResend = vi.fn(async () => ({
      ok: false,
      cooldownSeconds: 120,
      error: 'Too many verification emails were sent recently.',
    }))

    render(
      <GoldenKeyOTP
        email="student@college.edu"
        initialCooldownSeconds={0}
        onVerify={vi.fn(async () => ({ ok: true }))}
        onResend={onResend}
        onSuccessRedirect={vi.fn()}
      />,
    )

    const resendBtn = screen.getByRole('button', { name: /Resend Verification Code/i })
    fireEvent.click(resendBtn)

    expect(
      await screen.findByText(/Too many verification emails were sent recently/i),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Resend code in 120s/i })).toBeDisabled()
  })
})
