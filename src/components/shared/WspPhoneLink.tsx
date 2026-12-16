"use client";

import React from "react";
import { Send } from "lucide-react";
import { wspChatClick, wspChatHref } from "@/lib/wsp-send";

/** Teléfono del cliente en verde con ícono de enviar: abre su chat de WhatsApp sin ningún mensaje cargado. */
export function WspPhoneLink({ phone, name, className = "" }: { phone: string; name?: string; className?: string }) {
  const clean = phone.trim();
  if (!clean) return null;
  return (
    <a
      href={wspChatHref(clean)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(event) => wspChatClick(event, clean)}
      title="Abrir el chat de WhatsApp"
      aria-label={`Abrir el chat de WhatsApp${name ? ` con ${name}` : ""} (${clean})`}
      className={`inline-flex min-h-11 items-center gap-1.5 font-bold tabular-nums text-[#127a3e] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#127a3e] ${className}`}
    >
      {clean}
      <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
    </a>
  );
}
