import type { IndianStateOrUT } from "@/lib/constants/india";

export interface DestinationSuggestion {
  destination: string;
  district: string;
  stateName: IndianStateOrUT;
}

const DESTINATION_LOOKUP: ReadonlyArray<DestinationSuggestion & { aliases?: string[] }> = [
  // Kerala
  { destination: "Varkala", district: "Thiruvananthapuram", stateName: "Kerala" },
  { destination: "Kochi", district: "Ernakulam", stateName: "Kerala", aliases: ["Cochin", "Fort Kochi"] },
  { destination: "Munnar", district: "Idukki", stateName: "Kerala" },
  { destination: "Alleppey", district: "Alappuzha", stateName: "Kerala", aliases: ["Alappuzha"] },
  { destination: "Kovalam", district: "Thiruvananthapuram", stateName: "Kerala" },
  { destination: "Thiruvananthapuram", district: "Thiruvananthapuram", stateName: "Kerala", aliases: ["Trivandrum"] },
  { destination: "Wayanad", district: "Wayanad", stateName: "Kerala" },
  { destination: "Thekkady", district: "Idukki", stateName: "Kerala", aliases: ["Kumily"] },
  { destination: "Kumarakom", district: "Kottayam", stateName: "Kerala" },
  { destination: "Athirappilly", district: "Thrissur", stateName: "Kerala" },

  // West Bengal & Sikkim
  { destination: "Darjeeling", district: "Darjeeling", stateName: "West Bengal" },
  { destination: "Kalimpong", district: "Kalimpong", stateName: "West Bengal" },
  { destination: "Mirik", district: "Darjeeling", stateName: "West Bengal" },
  { destination: "Kurseong", district: "Darjeeling", stateName: "West Bengal" },
  { destination: "Sundarbans", district: "South 24 Parganas", stateName: "West Bengal" },
  { destination: "Digha", district: "Purba Medinipur", stateName: "West Bengal" },
  { destination: "Kolkata", district: "Kolkata", stateName: "West Bengal" },
  { destination: "Gangtok", district: "East Sikkim (Gangtok)", stateName: "Sikkim" },
  { destination: "Lachung", district: "Mangan (North Sikkim)", stateName: "Sikkim" },
  { destination: "Lachen", district: "Mangan (North Sikkim)", stateName: "Sikkim" },
  { destination: "Pelling", district: "Gyalshing (West Sikkim)", stateName: "Sikkim" },
  { destination: "North Sikkim", district: "Mangan", stateName: "Sikkim" },
  { destination: "Sikkim", district: "Gangtok", stateName: "Sikkim" },

  // Rajasthan
  { destination: "Jaipur", district: "Jaipur", stateName: "Rajasthan" },
  { destination: "Udaipur", district: "Udaipur", stateName: "Rajasthan" },
  { destination: "Jaisalmer", district: "Jaisalmer", stateName: "Rajasthan" },
  { destination: "Jodhpur", district: "Jodhpur", stateName: "Rajasthan" },
  { destination: "Pushkar", district: "Ajmer", stateName: "Rajasthan" },
  { destination: "Mount Abu", district: "Sirohi", stateName: "Rajasthan" },
  { destination: "Ranthambore", district: "Sawai Madhopur", stateName: "Rajasthan" },

  // Gujarat
  { destination: "Dwarka", district: "Devbhumi Dwarka", stateName: "Gujarat" },
  { destination: "Somnath", district: "Gir Somnath", stateName: "Gujarat" },
  { destination: "Rann of Kutch", district: "Kachchh", stateName: "Gujarat", aliases: ["Kutch", "Bhuj"] },
  { destination: "Gir", district: "Junagadh", stateName: "Gujarat", aliases: ["Sasan Gir"] },
  { destination: "Ahmedabad", district: "Ahmedabad", stateName: "Gujarat" },

  // Ladakh & Jammu and Kashmir
  { destination: "Leh", district: "Leh", stateName: "Ladakh" },
  { destination: "Ladakh", district: "Leh", stateName: "Ladakh" },
  { destination: "Nubra Valley", district: "Leh", stateName: "Ladakh", aliases: ["Nubra"] },
  { destination: "Pangong Lake", district: "Leh", stateName: "Ladakh", aliases: ["Pangong"] },
  { destination: "Kargil", district: "Kargil", stateName: "Ladakh" },
  { destination: "Srinagar", district: "Srinagar", stateName: "Jammu and Kashmir" },
  { destination: "Gulmarg", district: "Baramulla", stateName: "Jammu and Kashmir" },
  { destination: "Pahalgam", district: "Anantnag", stateName: "Jammu and Kashmir" },
  { destination: "Sonmarg", district: "Ganderbal", stateName: "Jammu and Kashmir" },

  // Himachal & Uttarakhand
  { destination: "Shimla", district: "Shimla", stateName: "Himachal Pradesh" },
  { destination: "Manali", district: "Kullu", stateName: "Himachal Pradesh" },
  { destination: "Dharamshala", district: "Kangra", stateName: "Himachal Pradesh", aliases: ["McLeod Ganj"] },
  { destination: "Dalhousie", district: "Chamba", stateName: "Himachal Pradesh" },
  { destination: "Spiti Valley", district: "Lahaul and Spiti", stateName: "Himachal Pradesh", aliases: ["Spiti", "Kaza"] },
  { destination: "Kasol", district: "Kullu", stateName: "Himachal Pradesh" },
  { destination: "Rishikesh", district: "Dehradun", stateName: "Uttarakhand" },
  { destination: "Mussoorie", district: "Dehradun", stateName: "Uttarakhand" },
  { destination: "Nainital", district: "Nainital", stateName: "Uttarakhand" },
  { destination: "Jim Corbett", district: "Nainital", stateName: "Uttarakhand", aliases: ["Corbett"] },
  { destination: "Haridwar", district: "Haridwar", stateName: "Uttarakhand" },

  // Goa & Maharashtra
  { destination: "Goa", district: "North / South Goa", stateName: "Goa", aliases: ["North Goa", "South Goa", "Panaji", "Calangute"] },
  { destination: "Lonavala", district: "Pune", stateName: "Maharashtra" },
  { destination: "Mahabaleshwar", district: "Satara", stateName: "Maharashtra" },
  { destination: "Mumbai", district: "Mumbai", stateName: "Maharashtra" },

  // South India (TN / KA)
  { destination: "Ooty", district: "Nilgiris", stateName: "Tamil Nadu", aliases: ["Udhagamandalam"] },
  { destination: "Kodaikanal", district: "Dindigul", stateName: "Tamil Nadu" },
  { destination: "Madurai", district: "Madurai", stateName: "Tamil Nadu" },
  { destination: "Rameshwaram", district: "Ramanathapuram", stateName: "Tamil Nadu" },
  { destination: "Kanyakumari", district: "Kanniyakumari", stateName: "Tamil Nadu" },
  { destination: "Coorg", district: "Kodagu", stateName: "Karnataka", aliases: ["Madikeri"] },
  { destination: "Mysore", district: "Mysuru", stateName: "Karnataka", aliases: ["Mysuru"] },
  { destination: "Hampi", district: "Vijayanagara", stateName: "Karnataka" },
  { destination: "Gokarna", district: "Uttara Kannada", stateName: "Karnataka" },

  // Islands & Northeast
  { destination: "Port Blair", district: "South Andaman", stateName: "Andaman and Nicobar Islands", aliases: ["Sri Vijaya Puram"] },
  { destination: "Havelock", district: "South Andaman", stateName: "Andaman and Nicobar Islands", aliases: ["Swaraj Dweep"] },
  { destination: "Andaman", district: "South Andaman", stateName: "Andaman and Nicobar Islands" },
  { destination: "Lakshadweep", district: "Lakshadweep", stateName: "Lakshadweep", aliases: ["Kavaratti", "Agatti"] },
  { destination: "Shillong", district: "East Khasi Hills", stateName: "Meghalaya" },
  { destination: "Cherrapunji", district: "East Khasi Hills", stateName: "Meghalaya", aliases: ["Sohra"] },
  { destination: "Kaziranga", district: "Golaghat", stateName: "Assam" },
  { destination: "Guwahati", district: "Kamrup Metropolitan", stateName: "Assam" },
  { destination: "Tawang", district: "Tawang", stateName: "Arunachal Pradesh" },

  // North / Central
  { destination: "Agra", district: "Agra", stateName: "Uttar Pradesh" },
  { destination: "Varanasi", district: "Varanasi", stateName: "Uttar Pradesh" },
  { destination: "Ayodhya", district: "Ayodhya", stateName: "Uttar Pradesh" },
  { destination: "Delhi", district: "New Delhi", stateName: "Delhi", aliases: ["New Delhi"] },
];

/**
 * Returns matching district and Indian State/UT suggestions for the given destination text.
 * Suggestions only — never auto-selects or locks the user's state choice.
 */
export function detectDestinationSuggestions(
  destinationTexts: string[]
): DestinationSuggestion[] {
  const results: DestinationSuggestion[] = [];
  const seen = new Set<string>();

  for (const raw of destinationTexts) {
    const query = raw.trim().toLowerCase();
    if (query.length < 2) continue;

    for (const entry of DESTINATION_LOOKUP) {
      const terms = [entry.destination, ...(entry.aliases ?? [])].map((t) =>
        t.toLowerCase()
      );
      const matched = terms.some(
        (term) =>
          term === query ||
          (query.length >= 3 && (term.includes(query) || query.includes(term)))
      );
      if (matched) {
        const key = `${entry.destination}|${entry.stateName}`;
        if (!seen.has(key)) {
          seen.add(key);
          results.push({
            destination: entry.destination,
            district: entry.district,
            stateName: entry.stateName,
          });
        }
      }
    }
  }

  return results.slice(0, 4);
}
