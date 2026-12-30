export default function Loading() {
  return (
    <div data-loading className="fixed inset-0 bg-[#08242c]">
      <p role="status" className="sr-only">
        Loading
      </p>
    </div>
  );
}
