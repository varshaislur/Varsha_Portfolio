import { redirect } from "next/navigation";

// The contact form now lives in the home page's Contact section.
export default function ContactPage() {
  redirect("/#contact");
}
