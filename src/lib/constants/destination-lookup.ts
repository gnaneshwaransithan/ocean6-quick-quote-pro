import type { IndianStateOrUT } from "@/lib/constants/india";

export interface DestinationSuggestion {
  destination: string;
  district: string;
  stateName: IndianStateOrUT;
}

const DESTINATION_LOOKUP: ReadonlyArray<DestinationSuggestion & { aliases?: string[] }> = [
  // Tamil Nadu
  { destination: "Ooty", district: "Nilgiris", stateName: "Tamil Nadu", aliases: ["Udhagamandalam", "Ootacamund"] },
  { destination: "Coonoor", district: "Nilgiris", stateName: "Tamil Nadu" },
  { destination: "Kotagiri", district: "Nilgiris", stateName: "Tamil Nadu" },
  { destination: "Kodaikanal", district: "Dindigul", stateName: "Tamil Nadu", aliases: ["Kodai"] },
  { destination: "Madurai", district: "Madurai", stateName: "Tamil Nadu" },
  { destination: "Rameshwaram", district: "Ramanathapuram", stateName: "Tamil Nadu", aliases: ["Rameswaram"] },
  { destination: "Kanyakumari", district: "Kanniyakumari", stateName: "Tamil Nadu", aliases: ["Kanniyakumari", "Cape Comorin"] },
  { destination: "Chennai", district: "Chennai", stateName: "Tamil Nadu", aliases: ["Madras"] },
  { destination: "Mahabalipuram", district: "Chengalpattu", stateName: "Tamil Nadu", aliases: ["Mamallapuram"] },
  { destination: "Kanchipuram", district: "Kanchipuram", stateName: "Tamil Nadu", aliases: ["Kancheepuram"] },
  { destination: "Coimbatore", district: "Coimbatore", stateName: "Tamil Nadu", aliases: ["Kovai"] },
  { destination: "Valparai", district: "Coimbatore", stateName: "Tamil Nadu" },
  { destination: "Yercaud", district: "Salem", stateName: "Tamil Nadu" },
  { destination: "Yelagiri", district: "Tirupathur", stateName: "Tamil Nadu" },
  { destination: "Thanjavur", district: "Thanjavur", stateName: "Tamil Nadu", aliases: ["Tanjore"] },
  { destination: "Kumbakonam", district: "Thanjavur", stateName: "Tamil Nadu" },
  { destination: "Tiruchirappalli", district: "Tiruchirappalli", stateName: "Tamil Nadu", aliases: ["Trichy", "Tiruchi"] },
  { destination: "Velankanni", district: "Nagapattinam", stateName: "Tamil Nadu" },
  { destination: "Tirunelveli", district: "Tirunelveli", stateName: "Tamil Nadu" },
  { destination: "Courtallam", district: "Tenkasi", stateName: "Tamil Nadu", aliases: ["Kutralam"] },
  { destination: "Hogenakkal", district: "Dharmapuri", stateName: "Tamil Nadu" },
  { destination: "Chettinad", district: "Sivaganga", stateName: "Tamil Nadu", aliases: ["Karaikudi"] },
  { destination: "Thoothukudi", district: "Thoothukudi", stateName: "Tamil Nadu", aliases: ["Tuticorin"] },
  { destination: "Vellore", district: "Vellore", stateName: "Tamil Nadu" },
  { destination: "Tiruvannamalai", district: "Tiruvannamalai", stateName: "Tamil Nadu" },
  { destination: "Dhanushkodi", district: "Ramanathapuram", stateName: "Tamil Nadu" },
  { destination: "Megamalai", district: "Theni", stateName: "Tamil Nadu" },
  { destination: "Dindigul", district: "Dindigul", stateName: "Tamil Nadu" },

  // Kerala
  { destination: "Munnar", district: "Idukki", stateName: "Kerala" },
  { destination: "Kochi", district: "Ernakulam", stateName: "Kerala", aliases: ["Cochin", "Fort Kochi", "Ernakulam"] },
  { destination: "Alleppey", district: "Alappuzha", stateName: "Kerala", aliases: ["Alappuzha"] },
  { destination: "Varkala", district: "Thiruvananthapuram", stateName: "Kerala" },
  { destination: "Kovalam", district: "Thiruvananthapuram", stateName: "Kerala" },
  { destination: "Poovar", district: "Thiruvananthapuram", stateName: "Kerala" },
  { destination: "Thiruvananthapuram", district: "Thiruvananthapuram", stateName: "Kerala", aliases: ["Trivandrum"] },
  { destination: "Wayanad", district: "Wayanad", stateName: "Kerala", aliases: ["Kalpetta", "Vythiri"] },
  { destination: "Thekkady", district: "Idukki", stateName: "Kerala", aliases: ["Kumily", "Periyar"] },
  { destination: "Kumarakom", district: "Kottayam", stateName: "Kerala" },
  { destination: "Athirappilly", district: "Thrissur", stateName: "Kerala", aliases: ["Athirapally"] },
  { destination: "Vagamon", district: "Idukki", stateName: "Kerala" },
  { destination: "Bekal", district: "Kasaragod", stateName: "Kerala" },
  { destination: "Kozhikode", district: "Kozhikode", stateName: "Kerala", aliases: ["Calicut"] },
  { destination: "Kannur", district: "Kannur", stateName: "Kerala" },
  { destination: "Thrissur", district: "Thrissur", stateName: "Kerala" },
  { destination: "Guruvayur", district: "Thrissur", stateName: "Kerala" },
  { destination: "Kollam", district: "Kollam", stateName: "Kerala", aliases: ["Quilon"] },
  { destination: "Jatayu", district: "Kollam", stateName: "Kerala", aliases: ["Chadayamangalam"] },
  { destination: "Marari", district: "Alappuzha", stateName: "Kerala", aliases: ["Mararikulam"] },
  { destination: "Idukki", district: "Idukki", stateName: "Kerala" },
  { destination: "Ponmudi", district: "Thiruvananthapuram", stateName: "Kerala" },

  // Karnataka
  { destination: "Mysuru", district: "Mysuru", stateName: "Karnataka", aliases: ["Mysore"] },
  { destination: "Coorg", district: "Kodagu", stateName: "Karnataka", aliases: ["Madikeri", "Kodagu", "Kushalnagar"] },
  { destination: "Bengaluru", district: "Bengaluru Urban", stateName: "Karnataka", aliases: ["Bangalore"] },
  { destination: "Hampi", district: "Vijayanagara", stateName: "Karnataka" },
  { destination: "Gokarna", district: "Uttara Kannada", stateName: "Karnataka" },
  { destination: "Chikmagalur", district: "Chikkamagaluru", stateName: "Karnataka", aliases: ["Chikkamagaluru"] },
  { destination: "Udupi", district: "Udupi", stateName: "Karnataka", aliases: ["Malpe"] },
  { destination: "Mangaluru", district: "Dakshina Kannada", stateName: "Karnataka", aliases: ["Mangalore"] },
  { destination: "Murudeshwar", district: "Uttara Kannada", stateName: "Karnataka" },
  { destination: "Dandeli", district: "Uttara Kannada", stateName: "Karnataka" },
  { destination: "Kabini", district: "Mysuru", stateName: "Karnataka" },
  { destination: "Bandipur", district: "Chamarajanagar", stateName: "Karnataka" },
  { destination: "Nagarhole", district: "Kodagu", stateName: "Karnataka" },
  { destination: "Badami", district: "Bagalkote", stateName: "Karnataka" },
  { destination: "Sakleshpur", district: "Hassan", stateName: "Karnataka" },
  { destination: "Jog Falls", district: "Shivamogga", stateName: "Karnataka", aliases: ["Shivamogga", "Shimoga"] },
  { destination: "Nandi Hills", district: "Chikkaballapur", stateName: "Karnataka" },
  { destination: "Karwar", district: "Uttara Kannada", stateName: "Karnataka" },

  // Goa & Puducherry
  { destination: "Goa", district: "North / South Goa", stateName: "Goa", aliases: ["North Goa", "South Goa", "Panaji", "Panjim", "Calangute", "Baga", "Anjuna", "Vagator", "Candolim", "Palolem", "Colva", "Margao"] },
  { destination: "Puducherry", district: "Puducherry", stateName: "Puducherry", aliases: ["Pondicherry", "Pondy", "Auroville"] },

  // West Bengal & Sikkim
  { destination: "Darjeeling", district: "Darjeeling", stateName: "West Bengal" },
  { destination: "Kalimpong", district: "Kalimpong", stateName: "West Bengal" },
  { destination: "Mirik", district: "Darjeeling", stateName: "West Bengal" },
  { destination: "Kurseong", district: "Darjeeling", stateName: "West Bengal" },
  { destination: "Sundarbans", district: "South 24 Parganas", stateName: "West Bengal", aliases: ["Sunderbans"] },
  { destination: "Digha", district: "Purba Medinipur", stateName: "West Bengal" },
  { destination: "Mandarmani", district: "Purba Medinipur", stateName: "West Bengal" },
  { destination: "Kolkata", district: "Kolkata", stateName: "West Bengal", aliases: ["Calcutta"] },
  { destination: "Shantiniketan", district: "Birbhum", stateName: "West Bengal", aliases: ["Santiniketan", "Bolpur"] },
  { destination: "Siliguri", district: "Darjeeling", stateName: "West Bengal" },
  { destination: "Dooars", district: "Jalpaiguri", stateName: "West Bengal", aliases: ["Jaldapara", "Lataguri", "Gorumara"] },
  { destination: "Lava", district: "Kalimpong", stateName: "West Bengal" },
  { destination: "Lolegaon", district: "Kalimpong", stateName: "West Bengal" },
  { destination: "Gangtok", district: "Gangtok", stateName: "Sikkim" },
  { destination: "Lachung", district: "Mangan", stateName: "Sikkim" },
  { destination: "Lachen", district: "Mangan", stateName: "Sikkim" },
  { destination: "Pelling", district: "Gyalshing", stateName: "Sikkim" },
  { destination: "North Sikkim", district: "Mangan", stateName: "Sikkim" },
  { destination: "West Sikkim", district: "Gyalshing", stateName: "Sikkim" },
  { destination: "Ravangla", district: "Namchi", stateName: "Sikkim" },
  { destination: "Namchi", district: "Namchi", stateName: "Sikkim" },
  { destination: "Zuluk", district: "Pakyong", stateName: "Sikkim" },
  { destination: "Yumthang", district: "Mangan", stateName: "Sikkim" },
  { destination: "Sikkim", district: "Gangtok", stateName: "Sikkim" },

  // Rajasthan
  { destination: "Jaipur", district: "Jaipur", stateName: "Rajasthan" },
  { destination: "Udaipur", district: "Udaipur", stateName: "Rajasthan" },
  { destination: "Jaisalmer", district: "Jaisalmer", stateName: "Rajasthan", aliases: ["Sam Sand Dunes"] },
  { destination: "Jodhpur", district: "Jodhpur", stateName: "Rajasthan" },
  { destination: "Pushkar", district: "Ajmer", stateName: "Rajasthan" },
  { destination: "Ajmer", district: "Ajmer", stateName: "Rajasthan" },
  { destination: "Mount Abu", district: "Sirohi", stateName: "Rajasthan", aliases: ["Mt Abu"] },
  { destination: "Ranthambore", district: "Sawai Madhopur", stateName: "Rajasthan", aliases: ["Sawai Madhopur"] },
  { destination: "Bikaner", district: "Bikaner", stateName: "Rajasthan" },
  { destination: "Chittorgarh", district: "Chittorgarh", stateName: "Rajasthan" },
  { destination: "Kumbhalgarh", district: "Rajsamand", stateName: "Rajasthan" },
  { destination: "Ranakpur", district: "Pali", stateName: "Rajasthan" },
  { destination: "Bundi", district: "Bundi", stateName: "Rajasthan" },
  { destination: "Mandawa", district: "Jhunjhunu", stateName: "Rajasthan" },
  { destination: "Khatu Shyam", district: "Sikar", stateName: "Rajasthan", aliases: ["Khatushyamji"] },
  { destination: "Nathdwara", district: "Rajsamand", stateName: "Rajasthan" },

  // Gujarat
  { destination: "Dwarka", district: "Devbhumi Dwarka", stateName: "Gujarat" },
  { destination: "Somnath", district: "Gir Somnath", stateName: "Gujarat" },
  { destination: "Rann of Kutch", district: "Kachchh", stateName: "Gujarat", aliases: ["Kutch", "Bhuj", "Dhordo", "White Rann"] },
  { destination: "Gir", district: "Junagadh", stateName: "Gujarat", aliases: ["Sasan Gir", "Gir National Park"] },
  { destination: "Ahmedabad", district: "Ahmedabad", stateName: "Gujarat" },
  { destination: "Statue of Unity", district: "Narmada", stateName: "Gujarat", aliases: ["Kevadia", "Ekta Nagar"] },
  { destination: "Saputara", district: "Dang", stateName: "Gujarat" },
  { destination: "Surat", district: "Surat", stateName: "Gujarat" },
  { destination: "Vadodara", district: "Vadodara", stateName: "Gujarat", aliases: ["Baroda"] },
  { destination: "Rajkot", district: "Rajkot", stateName: "Gujarat" },
  { destination: "Porbandar", district: "Porbandar", stateName: "Gujarat" },

  // Ladakh & Jammu and Kashmir
  { destination: "Leh", district: "Leh", stateName: "Ladakh" },
  { destination: "Ladakh", district: "Leh", stateName: "Ladakh" },
  { destination: "Nubra Valley", district: "Leh", stateName: "Ladakh", aliases: ["Nubra", "Hunder", "Diskit"] },
  { destination: "Pangong Lake", district: "Leh", stateName: "Ladakh", aliases: ["Pangong", "Pangong Tso"] },
  { destination: "Tso Moriri", district: "Leh", stateName: "Ladakh" },
  { destination: "Kargil", district: "Kargil", stateName: "Ladakh" },
  { destination: "Zanskar", district: "Kargil", stateName: "Ladakh" },
  { destination: "Srinagar", district: "Srinagar", stateName: "Jammu and Kashmir", aliases: ["Dal Lake"] },
  { destination: "Gulmarg", district: "Baramulla", stateName: "Jammu and Kashmir" },
  { destination: "Pahalgam", district: "Anantnag", stateName: "Jammu and Kashmir" },
  { destination: "Sonmarg", district: "Ganderbal", stateName: "Jammu and Kashmir", aliases: ["Sonamarg"] },
  { destination: "Kashmir", district: "Srinagar", stateName: "Jammu and Kashmir" },
  { destination: "Jammu", district: "Jammu", stateName: "Jammu and Kashmir" },
  { destination: "Katra", district: "Reasi", stateName: "Jammu and Kashmir", aliases: ["Vaishno Devi"] },
  { destination: "Patnitop", district: "Udhampur", stateName: "Jammu and Kashmir" },

  // Himachal Pradesh
  { destination: "Manali", district: "Kullu", stateName: "Himachal Pradesh", aliases: ["Solang Valley", "Rohtang"] },
  { destination: "Shimla", district: "Shimla", stateName: "Himachal Pradesh", aliases: ["Kufri"] },
  { destination: "Dharamshala", district: "Kangra", stateName: "Himachal Pradesh", aliases: ["McLeod Ganj", "Mcleodganj"] },
  { destination: "Dalhousie", district: "Chamba", stateName: "Himachal Pradesh", aliases: ["Khajjiar"] },
  { destination: "Spiti Valley", district: "Lahaul and Spiti", stateName: "Himachal Pradesh", aliases: ["Spiti", "Kaza"] },
  { destination: "Kasol", district: "Kullu", stateName: "Himachal Pradesh", aliases: ["Parvati Valley", "Manikaran"] },
  { destination: "Kullu", district: "Kullu", stateName: "Himachal Pradesh" },
  { destination: "Bir Billing", district: "Kangra", stateName: "Himachal Pradesh" },
  { destination: "Kasauli", district: "Solan", stateName: "Himachal Pradesh" },
  { destination: "Chail", district: "Solan", stateName: "Himachal Pradesh" },
  { destination: "Kinnaur", district: "Kinnaur", stateName: "Himachal Pradesh", aliases: ["Kalpa", "Sangla", "Chitkul"] },
  { destination: "Jibhi", district: "Kullu", stateName: "Himachal Pradesh", aliases: ["Tirthan Valley"] },

  // Uttarakhand
  { destination: "Rishikesh", district: "Dehradun", stateName: "Uttarakhand" },
  { destination: "Haridwar", district: "Haridwar", stateName: "Uttarakhand" },
  { destination: "Mussoorie", district: "Dehradun", stateName: "Uttarakhand" },
  { destination: "Dehradun", district: "Dehradun", stateName: "Uttarakhand" },
  { destination: "Nainital", district: "Nainital", stateName: "Uttarakhand" },
  { destination: "Bhimtal", district: "Nainital", stateName: "Uttarakhand" },
  { destination: "Jim Corbett", district: "Nainital", stateName: "Uttarakhand", aliases: ["Corbett", "Ramnagar"] },
  { destination: "Auli", district: "Chamoli", stateName: "Uttarakhand" },
  { destination: "Kedarnath", district: "Rudraprayag", stateName: "Uttarakhand" },
  { destination: "Badrinath", district: "Chamoli", stateName: "Uttarakhand" },
  { destination: "Gangotri", district: "Uttarkashi", stateName: "Uttarakhand" },
  { destination: "Yamunotri", district: "Uttarkashi", stateName: "Uttarakhand" },
  { destination: "Almora", district: "Almora", stateName: "Uttarakhand" },
  { destination: "Ranikhet", district: "Almora", stateName: "Uttarakhand" },
  { destination: "Kausani", district: "Bageshwar", stateName: "Uttarakhand" },
  { destination: "Mukteshwar", district: "Nainital", stateName: "Uttarakhand" },
  { destination: "Lansdowne", district: "Pauri Garhwal", stateName: "Uttarakhand" },
  { destination: "Valley of Flowers", district: "Chamoli", stateName: "Uttarakhand" },

  // Uttar Pradesh & Delhi
  { destination: "Varanasi", district: "Varanasi", stateName: "Uttar Pradesh", aliases: ["Banaras", "Benares", "Kashi"] },
  { destination: "Agra", district: "Agra", stateName: "Uttar Pradesh", aliases: ["Taj Mahal", "Fatehpur Sikri"] },
  { destination: "Ayodhya", district: "Ayodhya", stateName: "Uttar Pradesh" },
  { destination: "Mathura", district: "Mathura", stateName: "Uttar Pradesh" },
  { destination: "Vrindavan", district: "Mathura", stateName: "Uttar Pradesh" },
  { destination: "Prayagraj", district: "Prayagraj", stateName: "Uttar Pradesh", aliases: ["Allahabad"] },
  { destination: "Lucknow", district: "Lucknow", stateName: "Uttar Pradesh" },
  { destination: "Sarnath", district: "Varanasi", stateName: "Uttar Pradesh" },
  { destination: "Noida", district: "Gautam Buddha Nagar", stateName: "Uttar Pradesh" },
  { destination: "Delhi", district: "New Delhi", stateName: "Delhi", aliases: ["New Delhi"] },

  // Maharashtra
  { destination: "Mumbai", district: "Mumbai", stateName: "Maharashtra", aliases: ["Bombay"] },
  { destination: "Pune", district: "Pune", stateName: "Maharashtra" },
  { destination: "Lonavala", district: "Pune", stateName: "Maharashtra", aliases: ["Khandala"] },
  { destination: "Mahabaleshwar", district: "Satara", stateName: "Maharashtra", aliases: ["Panchgani"] },
  { destination: "Alibaug", district: "Raigad", stateName: "Maharashtra", aliases: ["Alibag"] },
  { destination: "Shirdi", district: "Ahilyanagar", stateName: "Maharashtra" },
  { destination: "Nashik", district: "Nashik", stateName: "Maharashtra", aliases: ["Nasik", "Trimbakeshwar"] },
  { destination: "Chhatrapati Sambhajinagar", district: "Chhatrapati Sambhajinagar", stateName: "Maharashtra", aliases: ["Aurangabad", "Ajanta", "Ellora"] },
  { destination: "Matheran", district: "Raigad", stateName: "Maharashtra" },
  { destination: "Tadoba", district: "Chandrapur", stateName: "Maharashtra" },
  { destination: "Nagpur", district: "Nagpur", stateName: "Maharashtra" },
  { destination: "Kolhapur", district: "Kolhapur", stateName: "Maharashtra" },

  // Andhra Pradesh & Telangana
  { destination: "Tirupati", district: "Tirupati", stateName: "Andhra Pradesh", aliases: ["Tirumala"] },
  { destination: "Visakhapatnam", district: "Visakhapatnam", stateName: "Andhra Pradesh", aliases: ["Vizag"] },
  { destination: "Araku Valley", district: "Alluri Sitharama Raju", stateName: "Andhra Pradesh", aliases: ["Araku"] },
  { destination: "Vijayawada", district: "NTR", stateName: "Andhra Pradesh" },
  { destination: "Srisailam", district: "Nandyal", stateName: "Andhra Pradesh" },
  { destination: "Hyderabad", district: "Hyderabad", stateName: "Telangana", aliases: ["Secunderabad", "Ramoji"] },
  { destination: "Warangal", district: "Warangal", stateName: "Telangana" },

  // Odisha, Madhya Pradesh, Bihar, Jharkhand, Chhattisgarh
  { destination: "Puri", district: "Puri", stateName: "Odisha", aliases: ["Jagannath Puri"] },
  { destination: "Konark", district: "Puri", stateName: "Odisha" },
  { destination: "Bhubaneswar", district: "Khordha", stateName: "Odisha" },
  { destination: "Chilika", district: "Khordha", stateName: "Odisha", aliases: ["Chilika Lake"] },
  { destination: "Ujjain", district: "Ujjain", stateName: "Madhya Pradesh", aliases: ["Mahakaleshwar"] },
  { destination: "Omkareshwar", district: "Khandwa", stateName: "Madhya Pradesh" },
  { destination: "Khajuraho", district: "Chhatarpur", stateName: "Madhya Pradesh" },
  { destination: "Indore", district: "Indore", stateName: "Madhya Pradesh" },
  { destination: "Bhopal", district: "Bhopal", stateName: "Madhya Pradesh" },
  { destination: "Pachmarhi", district: "Narmadapuram", stateName: "Madhya Pradesh" },
  { destination: "Kanha", district: "Mandla", stateName: "Madhya Pradesh" },
  { destination: "Bandhavgarh", district: "Umaria", stateName: "Madhya Pradesh" },
  { destination: "Pench", district: "Seoni", stateName: "Madhya Pradesh" },
  { destination: "Jabalpur", district: "Jabalpur", stateName: "Madhya Pradesh", aliases: ["Bhedaghat"] },
  { destination: "Gwalior", district: "Gwalior", stateName: "Madhya Pradesh" },
  { destination: "Bodh Gaya", district: "Gaya", stateName: "Bihar", aliases: ["Bodhgaya", "Gaya"] },
  { destination: "Rajgir", district: "Nalanda", stateName: "Bihar" },
  { destination: "Nalanda", district: "Nalanda", stateName: "Bihar" },
  { destination: "Patna", district: "Patna", stateName: "Bihar" },
  { destination: "Ranchi", district: "Ranchi", stateName: "Jharkhand" },
  { destination: "Deoghar", district: "Deoghar", stateName: "Jharkhand" },
  { destination: "Netarhat", district: "Latehar", stateName: "Jharkhand" },
  { destination: "Raipur", district: "Raipur", stateName: "Chhattisgarh" },
  { destination: "Chitrakote", district: "Bastar", stateName: "Chhattisgarh" },

  // Punjab, Haryana, Chandigarh
  { destination: "Amritsar", district: "Amritsar", stateName: "Punjab", aliases: ["Golden Temple"] },
  { destination: "Chandigarh", district: "Chandigarh", stateName: "Chandigarh" },
  { destination: "Gurugram", district: "Gurugram", stateName: "Haryana", aliases: ["Gurgaon"] },
  { destination: "Kurukshetra", district: "Kurukshetra", stateName: "Haryana" },

  // Islands
  { destination: "Port Blair", district: "South Andaman", stateName: "Andaman and Nicobar Islands", aliases: ["Sri Vijaya Puram"] },
  { destination: "Havelock", district: "South Andaman", stateName: "Andaman and Nicobar Islands", aliases: ["Swaraj Dweep", "Havelock Island"] },
  { destination: "Neil Island", district: "South Andaman", stateName: "Andaman and Nicobar Islands", aliases: ["Shaheed Dweep"] },
  { destination: "Andaman", district: "South Andaman", stateName: "Andaman and Nicobar Islands", aliases: ["Andaman and Nicobar"] },
  { destination: "Lakshadweep", district: "Lakshadweep", stateName: "Lakshadweep", aliases: ["Kavaratti", "Agatti", "Bangaram"] },
  { destination: "Diu", district: "Diu", stateName: "Dadra and Nagar Haveli and Daman and Diu" },
  { destination: "Daman", district: "Daman", stateName: "Dadra and Nagar Haveli and Daman and Diu" },

  // Northeast India
  { destination: "Shillong", district: "East Khasi Hills", stateName: "Meghalaya" },
  { destination: "Cherrapunji", district: "East Khasi Hills", stateName: "Meghalaya", aliases: ["Sohra"] },
  { destination: "Mawlynnong", district: "East Khasi Hills", stateName: "Meghalaya" },
  { destination: "Dawki", district: "West Jaintia Hills", stateName: "Meghalaya" },
  { destination: "Kaziranga", district: "Golaghat", stateName: "Assam" },
  { destination: "Guwahati", district: "Kamrup Metropolitan", stateName: "Assam", aliases: ["Kamakhya"] },
  { destination: "Majuli", district: "Majuli", stateName: "Assam" },
  { destination: "Tawang", district: "Tawang", stateName: "Arunachal Pradesh" },
  { destination: "Ziro", district: "Lower Subansiri", stateName: "Arunachal Pradesh" },
  { destination: "Bomdila", district: "West Kameng", stateName: "Arunachal Pradesh" },
  { destination: "Imphal", district: "Imphal West", stateName: "Manipur" },
  { destination: "Loktak Lake", district: "Bishnupur", stateName: "Manipur" },
  { destination: "Kohima", district: "Kohima", stateName: "Nagaland" },
  { destination: "Aizawl", district: "Aizawl", stateName: "Mizoram" },
  { destination: "Agartala", district: "West Tripura", stateName: "Tripura" },
];

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ");
}

function entryTerms(entry: DestinationSuggestion & { aliases?: string[] }): string[] {
  return [entry.destination, ...(entry.aliases ?? [])].map(normalizeText);
}

/**
 * Returns a confident, unambiguous Indian State/UT match for a single destination string.
 * Returns null when unknown or ambiguous so the user can select manually without wrong auto-fills.
 */
export function detectUniqueStateForDestination(
  destinationText: string
): IndianStateOrUT | null {
  const query = normalizeText(destinationText);
  if (query.length < 2) return null;

  // 1. Exact term/alias match first
  const exactStates = new Set<IndianStateOrUT>();
  for (const entry of DESTINATION_LOOKUP) {
    if (entryTerms(entry).includes(query)) {
      exactStates.add(entry.stateName);
    }
  }
  if (exactStates.size === 1) {
    return Array.from(exactStates)[0];
  }
  if (exactStates.size > 1) {
    return null; // Ambiguous exact match
  }

  // 2. Conservative word-boundary match for longer inputs (e.g. "Munnar Hills", "Jaipur Tour")
  if (query.length >= 4) {
    const partialStates = new Set<IndianStateOrUT>();
    for (const entry of DESTINATION_LOOKUP) {
      const matched = entryTerms(entry).some((term) => {
        if (term.length < 4) return false;
        const paddedQuery = ` ${query} `;
        const paddedTerm = ` ${term} `;
        return paddedQuery.includes(paddedTerm);
      });
      if (matched) {
        partialStates.add(entry.stateName);
      }
    }
    if (partialStates.size === 1) {
      return Array.from(partialStates)[0];
    }
  }

  return null;
}

/**
 * Returns matching district and Indian State/UT suggestions for the given destination text.
 */
export function detectDestinationSuggestions(
  destinationTexts: string[]
): DestinationSuggestion[] {
  const exactResults: DestinationSuggestion[] = [];
  const partialResults: DestinationSuggestion[] = [];
  const seen = new Set<string>();

  for (const raw of destinationTexts) {
    const query = normalizeText(raw);
    if (query.length < 2) continue;

    for (const entry of DESTINATION_LOOKUP) {
      const terms = entryTerms(entry);
      const isExact = terms.includes(query);
      const isPartial =
        !isExact &&
        query.length >= 3 &&
        terms.some((term) => term.includes(query) || query.includes(term));

      if (isExact || isPartial) {
        const key = `${entry.destination}|${entry.stateName}`;
        if (!seen.has(key)) {
          seen.add(key);
          const item: DestinationSuggestion = {
            destination: entry.destination,
            district: entry.district,
            stateName: entry.stateName,
          };
          if (isExact) {
            exactResults.push(item);
          } else {
            partialResults.push(item);
          }
        }
      }
    }
  }

  return [...exactResults, ...partialResults].slice(0, 5);
}
