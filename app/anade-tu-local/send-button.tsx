"use client"

import { SignInButton, useAuth } from "@clerk/nextjs"

import { Button } from "@/components/ui/button"

const className =
  "h-11 rounded-full px-5 text-base transition-[background-color,scale,opacity] duration-150 ease-out active:not-aria-[haspopup]:translate-y-0 motion-safe:active:scale-[0.97]"

/**
 * The account comes last: everything is already written by then. Signed out,
 * the same button opens Clerk's window over the page and the draft stays.
 */
export function SendButton({
  isReady,
  onSend,
  isSending,
}: {
  /** Nothing missing; until then, pressing it points at what is. */
  isReady: boolean
  onSend: () => void
  isSending: boolean
}) {
  const { isLoaded, isSignedIn } = useAuth()

  if (isReady && isLoaded && !isSignedIn) {
    return (
      <SignInButton
        forceRedirectUrl="/anade-tu-local"
        mode="modal"
        signUpForceRedirectUrl="/anade-tu-local"
      >
        <Button className={className} type="button">
          Entrar para enviar
        </Button>
      </SignInButton>
    )
  }

  return (
    <Button
      className={className}
      disabled={isSending}
      onClick={onSend}
      type="button"
    >
      {isSending ? "Enviando..." : "Enviar"}
    </Button>
  )
}
