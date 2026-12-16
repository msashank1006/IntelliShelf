import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { GoldenKeyOtpVerification } from './GoldenKeyOtpVerification'

describe('GoldenKeyOtpVerification', () => {
  it('progressively shapes key teeth, handles paste, and unlocks on valid server OTP', async () => {
    const onVerify = vi.fn(async () => ({ ok: true }))
    const onResend = vi.fn(async () => ({ ok: true }))
    const onSuccessRedirect = vi.fn()

    render(
      <GoldenKeyOtpVerification
        email="student@college.edu"
        codeLength={6}
        onVerify={onVerify}
        onResend={onResend}
        onSuccessRedirect={onSuccessRedirect}
      />,
    )

    expect(screen.getByText(/Key Teeth Forged: 0 \/ 6/i)).toBeInTheDocument()

    const digit1 = screen.getByLabelText('Verification digit 1 of 6')
    fireEvent.paste(digit1, {
      clipboardData: {
        getData: () => '482915',
      },
    })

    await waitFor(() => {
      expect(onVerify).toHaveBeenCalledWith('482915')
    })

    expect(
      await screen.findByText(/Email verified! Unlocking your IntelliShelf portal/i),
    ).toBeInTheDocument()
  })

  it('displays invalid/expired OTP error feedback without fabricating success', async () => {
    const onVerify = vi.fn(async () => ({
      ok: false,
      error: 'Token has expired or is invalid',
    }))
    const onResend = vi.fn(async () => ({ ok: true }))

    render(
      <GoldenKeyOtpVerification
        email="student@college.edu"
        codeLength={6}
        onVerify={onVerify}
        onResend={onResend}
        onSuccessRedirect={vi.fn()}
      />,
    )

    const digit1 = screen.getByLabelText('Verification digit 1 of 6')
    fireEvent.paste(digit1, {
      clipboardData: {
        getData: () => '123456',
      },
    })

    expect(await screen.findByText(/Token has expired or is invalid/i)).toBeInTheDocument()
    expect(screen.getByText(/Your previous OTP expired/i)).toBeInTheDocument()
  })
})
