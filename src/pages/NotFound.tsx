import { Link } from "react-router-dom";
import { Empty, Logo, useTitle } from "@/components/app/bits";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  useTitle("Page not found");
  return <div className="container py-6"><Logo /><main className="py-16"><Empty title="There is no page here" action={<Button asChild><Link to="/">Go to the start</Link></Button>}>The link may be old or mistyped.</Empty></main></div>;
}
