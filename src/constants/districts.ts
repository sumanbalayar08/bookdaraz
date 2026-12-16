import type { Lang } from '@/i18n';

export interface District {
  /** Stored on books; never change an id once used. */
  id: string;
  en: string;
  ne: string;
  /** Approximate coordinates of the district headquarters. */
  lat: number;
  lng: number;
}

const d = (id: string, en: string, ne: string, lat: number, lng: number): District => ({ id, en, ne, lat, lng });

/** All 77 districts of Nepal, alphabetical in English. */
export const DISTRICTS: District[] = [
  d('achham', 'Achham', 'अछाम', 29.15, 81.28),
  d('arghakhanchi', 'Arghakhanchi', 'अर्घाखाँची', 27.97, 83.13),
  d('baglung', 'Baglung', 'बागलुङ', 28.27, 83.59),
  d('baitadi', 'Baitadi', 'बैतडी', 29.53, 80.47),
  d('bajhang', 'Bajhang', 'बझाङ', 29.55, 81.2),
  d('bajura', 'Bajura', 'बाजुरा', 29.45, 81.49),
  d('banke', 'Banke', 'बाँके', 28.05, 81.62),
  d('bara', 'Bara', 'बारा', 27.03, 85.0),
  d('bardiya', 'Bardiya', 'बर्दिया', 28.2, 81.34),
  d('bhaktapur', 'Bhaktapur', 'भक्तपुर', 27.67, 85.43),
  d('bhojpur', 'Bhojpur', 'भोजपुर', 27.17, 87.05),
  d('chitwan', 'Chitwan', 'चितवन', 27.68, 84.43),
  d('dadeldhura', 'Dadeldhura', 'डडेल्धुरा', 29.3, 80.58),
  d('dailekh', 'Dailekh', 'दैलेख', 28.84, 81.71),
  d('dang', 'Dang', 'दाङ', 28.04, 82.49),
  d('darchula', 'Darchula', 'दार्चुला', 29.85, 80.54),
  d('dhading', 'Dhading', 'धादिङ', 27.91, 84.9),
  d('dhankuta', 'Dhankuta', 'धनकुटा', 26.98, 87.34),
  d('dhanusha', 'Dhanusha', 'धनुषा', 26.73, 85.93),
  d('dolakha', 'Dolakha', 'दोलखा', 27.67, 86.04),
  d('dolpa', 'Dolpa', 'डोल्पा', 28.94, 82.91),
  d('doti', 'Doti', 'डोटी', 29.26, 80.94),
  d('gorkha', 'Gorkha', 'गोरखा', 28.0, 84.63),
  d('gulmi', 'Gulmi', 'गुल्मी', 28.07, 83.25),
  d('humla', 'Humla', 'हुम्ला', 29.97, 81.82),
  d('ilam', 'Ilam', 'इलाम', 26.91, 87.93),
  d('jajarkot', 'Jajarkot', 'जाजरकोट', 28.7, 82.2),
  d('jhapa', 'Jhapa', 'झापा', 26.57, 88.08),
  d('jumla', 'Jumla', 'जुम्ला', 29.27, 82.18),
  d('kailali', 'Kailali', 'कैलाली', 28.7, 80.59),
  d('kalikot', 'Kalikot', 'कालिकोट', 29.14, 81.62),
  d('kanchanpur', 'Kanchanpur', 'कञ्चनपुर', 28.96, 80.18),
  d('kapilvastu', 'Kapilvastu', 'कपिलवस्तु', 27.55, 83.05),
  d('kaski', 'Kaski', 'कास्की', 28.21, 83.99),
  d('kathmandu', 'Kathmandu', 'काठमाडौँ', 27.71, 85.32),
  d('kavrepalanchok', 'Kavrepalanchok', 'काभ्रेपलाञ्चोक', 27.62, 85.55),
  d('khotang', 'Khotang', 'खोटाङ', 27.2, 86.79),
  d('lalitpur', 'Lalitpur', 'ललितपुर', 27.66, 85.32),
  d('lamjung', 'Lamjung', 'लमजुङ', 28.23, 84.38),
  d('mahottari', 'Mahottari', 'महोत्तरी', 26.65, 85.8),
  d('makwanpur', 'Makwanpur', 'मकवानपुर', 27.43, 85.03),
  d('manang', 'Manang', 'मनाङ', 28.55, 84.24),
  d('morang', 'Morang', 'मोरङ', 26.46, 87.28),
  d('mugu', 'Mugu', 'मुगु', 29.55, 82.16),
  d('mustang', 'Mustang', 'मुस्ताङ', 28.78, 83.72),
  d('myagdi', 'Myagdi', 'म्याग्दी', 28.34, 83.57),
  d('nawalpur', 'Nawalpur (Nawalparasi East)', 'नवलपुर (नवलपरासी पूर्व)', 27.65, 84.12),
  d('nuwakot', 'Nuwakot', 'नुवाकोट', 27.89, 85.16),
  d('okhaldhunga', 'Okhaldhunga', 'ओखलढुङ्गा', 27.32, 86.5),
  d('palpa', 'Palpa', 'पाल्पा', 27.87, 83.55),
  d('panchthar', 'Panchthar', 'पाँचथर', 27.15, 87.76),
  d('parasi', 'Parasi (Nawalparasi West)', 'परासी (नवलपरासी पश्चिम)', 27.53, 83.67),
  d('parbat', 'Parbat', 'पर्वत', 28.22, 83.68),
  d('parsa', 'Parsa', 'पर्सा', 27.01, 84.88),
  d('pyuthan', 'Pyuthan', 'प्यूठान', 28.1, 82.85),
  d('ramechhap', 'Ramechhap', 'रामेछाप', 27.4, 86.06),
  d('rasuwa', 'Rasuwa', 'रसुवा', 28.11, 85.3),
  d('rautahat', 'Rautahat', 'रौतहट', 26.77, 85.27),
  d('rolpa', 'Rolpa', 'रोल्पा', 28.3, 82.63),
  d('rukum_east', 'Rukum East', 'रुकुम पूर्व', 28.6, 82.63),
  d('rukum_west', 'Rukum West', 'रुकुम पश्चिम', 28.63, 82.48),
  d('rupandehi', 'Rupandehi', 'रुपन्देही', 27.6, 83.45),
  d('salyan', 'Salyan', 'सल्यान', 28.38, 82.16),
  d('sankhuwasabha', 'Sankhuwasabha', 'सङ्खुवासभा', 27.37, 87.21),
  d('saptari', 'Saptari', 'सप्तरी', 26.54, 86.75),
  d('sarlahi', 'Sarlahi', 'सर्लाही', 26.86, 85.56),
  d('sindhuli', 'Sindhuli', 'सिन्धुली', 27.21, 85.91),
  d('sindhupalchok', 'Sindhupalchok', 'सिन्धुपाल्चोक', 27.78, 85.71),
  d('siraha', 'Siraha', 'सिराहा', 26.65, 86.21),
  d('solukhumbu', 'Solukhumbu', 'सोलुखुम्बु', 27.5, 86.58),
  d('sunsari', 'Sunsari', 'सुनसरी', 26.6, 87.15),
  d('surkhet', 'Surkhet', 'सुर्खेत', 28.6, 81.63),
  d('syangja', 'Syangja', 'स्याङ्जा', 28.09, 83.87),
  d('tanahun', 'Tanahun', 'तनहुँ', 27.97, 84.27),
  d('taplejung', 'Taplejung', 'ताप्लेजुङ', 27.35, 87.67),
  d('terhathum', 'Terhathum', 'तेह्रथुम', 27.13, 87.54),
  d('udayapur', 'Udayapur', 'उदयपुर', 26.79, 86.7),
];

const BY_ID = new Map(DISTRICTS.map((x) => [x.id, x]));

export function districtName(id: string | undefined, lang: Lang): string {
  const found = id ? BY_ID.get(id) : undefined;
  return found ? found[lang] : '';
}

/** "Baneshwor, Kathmandu", or just the district. Empty for listings made before locations existed. */
export function locationLabel(book: { district?: string; area?: string }, lang: Lang): string {
  return [book.area, districtName(book.district, lang)].filter(Boolean).join(', ');
}
