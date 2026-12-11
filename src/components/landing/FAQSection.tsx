import FAQList from "@/components/faq/FAQList";

export default function FAQSection() {
  return (
    <section className="relative py-24 lg:py-32 bg-paper" id="faq">
      <div className="mx-auto max-w-3xl px-6 lg:px-10">
        {/* Header */}
        <div className="text-center mb-12 space-y-2">
          <h2 className="text-[2rem] sm:text-[2.5rem] font-medium text-stone-900 leading-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-[0.90625rem] text-stone-600 font-medium">
            Everything you need to know about JinWriter.
          </p>
        </div>

        <FAQList />
      </div>
    </section>
  );
}
