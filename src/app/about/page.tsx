import type { Metadata } from "next";
import { Card } from "@/components/ui";

export const metadata: Metadata = { title: "About" };

const linkClass = "font-medium text-accent underline";

export default function AboutPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold">About this demo</h1>
      <div className="mt-4 space-y-4">
        <p>
          I&apos;m Abhay Yadav. I am applying for the Customer Success Associate role at Vaani, and I wanted to show how
          I would do the job instead of only describing it. The job starts when an account goes live, so this site
          starts there too: which customers need a call today, and why.
        </p>
        <p>
          Every score comes from simple rules you can read on each account page. From there I can draft a check-in,
          log what the customer said, write up an issue for the engineers, and group feedback for the product team.
          Issues and feedback stay open until the customer has heard back, because closing the loop is the part that is
          easiest to forget.
        </p>
      </div>

      <Card className="mt-8">
        <h2 className="font-semibold">What is real and what is not</h2>
        {/* Abhay to confirm the TRVoice wording before this goes public. */}
        <p className="mt-2">
          I haven&apos;t built a voice agent on Vaani&apos;s platform yet. At Infralyte I worked on TRVoice (transcribing
          Arabic radio-channel audio with Whisper and separating speakers with pyannote).
        </p>
        <p className="mt-2">
          Every account, number and quote on this site is made up. It is a personal project, not an official Vaani
          product, and it does not connect to Vaani&apos;s systems.
        </p>
      </Card>

      <h2 className="mt-8 font-semibold">Find me</h2>
      <ul className="mt-2 space-y-1">
        <li>
          <a href="https://www.linkedin.com/in/abhay-yadav-iiitnr/" className={linkClass}>
            LinkedIn: abhay-yadav-iiitnr
          </a>
        </li>
        <li>
          <a href="https://github.com/abhay1074" className={linkClass}>
            GitHub: abhay1074
          </a>
        </li>
      </ul>
    </div>
  );
}
