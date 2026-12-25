import type { ReactNode } from "react";
import type { Network } from "@/data/profile";

interface NetworkLinkProps {
  network: Network;
  className: string;
  /** Texto no lugar do nome da rede */
  children?: ReactNode;
}

/** Link para uma rede, sempre com o ícone dela */
const NetworkLink = ({ network, className, children = network.label }: NetworkLinkProps) => (
  <a href={network.href} target="_blank" rel="noopener noreferrer" className={`whitespace-nowrap ${className}`}>
    <network.icon aria-hidden="true" className="mr-1 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" />
    {children}
  </a>
);

export default NetworkLink;
