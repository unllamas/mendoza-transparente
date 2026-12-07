/**
 * Fila de un listado que enlaza a una ficha, salvo que la ficha esté fuera del índice (src/noindex.ts): ahí se
 * muestra como fila de texto, sin enlace, igual que en el HTML prerenderizado. Así el listado sigue completo, pero no
 * empuja a los buscadores fichas finas (épica #207, issue #200).
 *
 * `path` es la ruta ya armada («/proveedores/acme-30…»), la que se busca en la lista. `trailing` (la flecha) solo va
 * cuando la fila se puede tocar. `plainClassName` reemplaza el estilo de la fila sin enlace (por defecto, una fila
 * informativa de lista; una tarjeta pasa el suyo).
 */
import { listRowVariants } from "@mt/ui/components/card";
import { Link, type LinkComponentProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { NOINDEX } from "@/noindex.ts";

export function RowLink({
  path,
  trailing,
  plainClassName,
  children,
  ...link
}: LinkComponentProps & { path: string; trailing?: ReactNode; plainClassName?: string; children: ReactNode }) {
  if (NOINDEX.has(path)) return <div className={plainClassName ?? listRowVariants({ interactive: false })}>{children}</div>;
  return (
    <Link {...link}>
      {children}
      {trailing}
    </Link>
  );
}
