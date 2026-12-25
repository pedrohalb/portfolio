import { useState } from "react";

const SingularityButton = ({ onStart }: { onStart: () => void }) => {
  const [state, setState] = useState<"idle" | "running" | "done">("idle");

  const start = async () => {
    setState("running");
    const { engulfPage } = await import("@/lib/space/engulfPage");
    onStart();
    engulfPage(() => setState("done"));
  };

  return (
    <>
      <button
        onClick={start}
        disabled={state !== "idle"}
        aria-label="Ativar a singularidade"
        className="fixed bottom-6 left-6 z-[1000] h-9 w-9 rounded-full border border-white/[.12] text-sm text-[#9ca3af] transition-colors hover:border-[#ff4500] hover:text-[#ff4500] disabled:pointer-events-none"
      >
        !
      </button>
      {state === "done" && (
        <button
          onClick={() => window.location.reload()}
          autoFocus
          className="space-zone-in fixed bottom-6 left-1/2 z-[1000] -ml-10 w-20 border border-white/[.12] py-2 text-xs text-[#9ca3af] transition-colors hover:border-[#ff4500] hover:text-[#ff4500]"
        >
          Voltar
        </button>
      )}
    </>
  );
};

export default SingularityButton;
