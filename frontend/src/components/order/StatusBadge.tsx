import Badge from "../ui/Badge";
import { isActiveStatus, statusMeta } from "../../lib/format";

const StatusBadge = ({ status }: { status: string }) => {
  const { label, tone } = statusMeta(status);
  return (
    <Badge tone={tone} dot pulse={isActiveStatus(status)}>
      {label}
    </Badge>
  );
};

export default StatusBadge;
