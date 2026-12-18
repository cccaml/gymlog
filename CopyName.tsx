import React, { useState, useEffect } from "react";
import { Copy, Check } from "lucide-react";

export function CopyName({ name }: { name: string }) {
  const [copied, setCopied] = useState("");
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(""), 1800);
    return () => clearTimeout(id);
  }, [copied]);
  return (
    <button
      type="button"
      className="copy-name"
      aria-label={"Copiar nombre de " + name}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(name);
          setCopied(name);
        } catch {
          window.prompt("Mantén pulsado el nombre para copiarlo", name);
        }
      }}
    >
      {copied === name ? <Check size={19} /> : <Copy size={18} />}
      <span role="status">{copied === name ? "Copiado" : ""}</span>
    </button>
  );
}
