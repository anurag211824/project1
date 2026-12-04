import { Link } from "react-router-dom";
import { LuCompass } from "react-icons/lu";
import EmptyState from "../components/ui/EmptyState";
import { buttonClass } from "../components/ui/Button";

const NotFound = () => (
  <EmptyState
    className="min-h-[70vh] justify-center"
    icon={<LuCompass />}
    title="This page wandered off"
    description="The link may be broken or the page may have moved."
    action={
      <Link to="/" className={buttonClass("primary", "md")}>
        Take me home
      </Link>
    }
  />
);

export default NotFound;
