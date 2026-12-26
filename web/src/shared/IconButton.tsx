import type { ButtonHTMLAttributes, ReactElement } from "react";

import { Icon, type IconName } from "@/icons/Icon";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly icon: IconName;
  readonly label: string;
  readonly hint?: string;
}

export function IconButton({ icon, label, hint = label, ...button }: IconButtonProps): ReactElement {
  return (
    <button className="icon-button" type="button" aria-label={label} title={hint} {...button}>
      <Icon name={icon} />
    </button>
  );
}
