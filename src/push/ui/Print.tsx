"use client";

export function Print() {
  return (
    <button type="button" className="push-it scripted" onClick={() => print()}>
      Print this page
    </button>
  );
}
