export interface ToastProps {
  readonly message: string;
  readonly tone?: "neutral" | "success" | "danger";
}

export function Toast({ message, tone = "neutral" }: ToastProps) {
  return <div className="toast" role="status" data-tone={tone}>{message}</div>;
}
