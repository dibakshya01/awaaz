/** Sample municipal help corpus for the pilot demo. Not official guidance. */
export const FAQ = [
  { id: "birth-certificate", title: "Birth certificate", office: "Registrar of Births and Deaths, Borough Office", officer: "Births & Deaths desk", documents: ["Hospital discharge summary", "Parents' photo ID", "Address proof"], timeline: "About 7 working days", steps: "Apply within 21 days of birth to avoid a late fee; submit documents; collect or download." },
  { id: "death-certificate", title: "Death certificate", office: "Registrar of Births and Deaths, Borough Office", officer: "Births & Deaths desk", documents: ["Medical certificate of cause of death", "ID of deceased", "Applicant's ID"], timeline: "About 7 working days", steps: "Register within 21 days; submit documents; collect." },
  { id: "marriage-certificate", title: "Marriage registration", office: "Marriage Registration Office", officer: "Marriage officer's desk", documents: ["Age proof of both", "Address proof", "Wedding photograph", "Three witnesses with ID"], timeline: "About 30 days including notice", steps: "File notice, wait the notice period, attend with witnesses and sign." },
  { id: "trade-licence", title: "Trade licence", office: "Licence Department", officer: "Licence inspector", documents: ["Address proof of premises", "Owner ID and PAN", "Rent agreement or property tax receipt"], timeline: "About 15 working days", steps: "Apply, pay fee, inspection, issue." },
  { id: "property-tax", title: "Property tax", office: "Assessment and Collection Department", officer: "Collection counter", documents: ["Assessee number", "Previous receipt"], timeline: "Same day", steps: "Pay online or at the counter; early payment may carry a rebate." },
  { id: "water-connection", title: "New water connection", office: "Water Supply Department", officer: "Assistant engineer, water", documents: ["Property tax receipt", "ID proof", "Building plan"], timeline: "About 30 days", steps: "Apply, site visit, pay charges, connection." },
  { id: "garbage-schedule", title: "Waste collection", office: "Solid Waste Management", officer: "Ward sanitation supervisor", documents: [], timeline: "Daily", steps: "Door-to-door collection every morning; keep wet and dry waste separate." },
] as const;

export const findFaq = (topic: string) => {
  const words = topic.toLowerCase().match(/[a-z]{3,}/g) || [];
  return FAQ.map((f) => ({ f, score: words.filter((w) => `${f.id} ${f.title}`.toLowerCase().includes(w)).length })).sort((a, b) => b.score - a.score).filter((x) => x.score > 0).slice(0, 2).map((x) => x.f);
};
