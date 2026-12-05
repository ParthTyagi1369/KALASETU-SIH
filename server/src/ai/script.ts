/**
 * The authored content behind the voice pipeline: the transcript an artisan is
 * taken to have spoken, the attributes read out of it, and the listing written
 * from it.
 *
 * This is the whole of stages 1–4 — there is no model call anywhere in the
 * request path, so the flow is identical every run and works with no network.
 *
 * The Hindi script is the one the KALASETU demo is built around, with an English
 * variant for the `en` locale. The other ten languages fall back to the Hindi
 * script under their own label; authoring one per language is the natural next
 * step, as is one script per craft so every seeded artisan demos coherently.
 */
import type { VoiceDraft } from '../domain/types.ts';

export interface VoiceScript {
  language: string;
  chunks: string[];
  translation: string;
}

const HINDI: VoiceScript = {
  language: 'Hindi',
  chunks: [
    'मैं बांस की टोकरी बनाता हूँ',
    ' — यह पूरी तरह हाथ से बुनी जाती है।',
    ' बांस हमारे गाँव बरियातू के पास से आता है,',
    ' बरसात के बाद काटा हुआ।',
    ' एक टोकरी बनाने में तीन दिन लगते हैं।',
    ' इसकी कीमत लगभग आठ सौ रुपये है।',
  ],
  translation:
    'I make bamboo baskets — completely handwoven. The bamboo comes from near our village ' +
    'Bariyatu, cut after the monsoon. One basket takes three days to make. It costs around ' +
    'eight hundred rupees.',
};

const ENGLISH: VoiceScript = {
  language: 'English',
  chunks: [
    'I make bamboo baskets',
    ' — every one is woven completely by hand.',
    ' The bamboo comes from near our village Bariyatu,',
    ' cut after the monsoon when it is hardest.',
    ' One basket takes three days to finish.',
    ' It costs around eight hundred rupees.',
  ],
  translation:
    'I make bamboo baskets — every one is woven completely by hand. The bamboo comes from ' +
    'near our village Bariyatu, cut after the monsoon when it is hardest. One basket takes ' +
    'three days to finish. It costs around eight hundred rupees.',
};

const LANGUAGE_NAMES: Record<string, string> = {
  hi: 'Hindi', en: 'English', bn: 'Bengali', ta: 'Tamil', gu: 'Gujarati',
  te: 'Telugu', mr: 'Marathi', kn: 'Kannada', or: 'Odia', pa: 'Punjabi',
  ml: 'Malayalam', as: 'Assamese',
};

export const languageName = (code: string) => LANGUAGE_NAMES[code] ?? 'Hindi';

export const scriptFor = (lang: string): VoiceScript =>
  lang === 'en' ? ENGLISH : { ...HINDI, language: languageName(lang) };

export const EXTRACTED: Record<string, { local: string; value: string }> = {
  Product: { local: 'बांस की टोकरी', value: 'Bamboo Fruit Basket' },
  Category: { local: 'बांस शिल्प', value: 'Bamboo Craft' },
  Material: { local: 'बांस', value: 'Kanak Kaich Bamboo' },
  Technique: { local: 'हस्तनिर्मित', value: 'Hand-split coil weave' },
  Region: { local: 'झारखंड', value: 'Bariyatu, Jharkhand' },
  'Lead time': { local: 'तीन दिन', value: '3 days per piece' },
  Price: { local: '₹800', value: '₹799' },
};

export const DRAFT: VoiceDraft = {
  title: 'Handwoven Bamboo Fruit Basket',
  titleLocal: 'बांस की टोकरी',
  category: 'bamboo',
  motif: 'bamboo',
  material: 'Kanak Kaich bamboo, natural cane binding',
  technique: 'Hand-split coil weave, sun-cured',
  dimensions: '30 × 30 × 14 cm',
  weight: '420 g',
  leadTimeDays: 12,
  price: 799,
  description:
    'A deep, wide-mouthed fruit basket hand-woven from Kanak Kaich bamboo cut after the ' +
    'monsoon, when the culms are at their hardest. Each basket is split, soaked and coiled ' +
    'by hand over three days in the village of Bariyatu, Jharkhand. Naturally ventilated, ' +
    'plastic-free and finished with a food-safe sun cure.',
  craftStory:
    'Woven in Bariyatu, Jharkhand from bamboo cut only after the monsoon, when the culms are ' +
    'hardest. Seven generations of my family have shaped bamboo from these groves — my ' +
    'grandfather taught me to read the grain before the first cut.',
  tags: [
    'handmade', 'bamboo', 'eco-friendly', 'plastic-free', 'kitchen storage',
    'Jharkhand craft', 'fruit basket', 'gifting', 'tribal craft', 'sustainable',
  ],
  social: [
    {
      platform: 'Instagram',
      text:
        'Three days. One pair of hands. Zero plastic. 🌿\n\nEvery basket from Bariyatu is ' +
        'split, soaked and coiled by hand from post-monsoon bamboo — the season when it is ' +
        'hardest and lasts longest.\n\n#HandmadeInIndia #BambooCraft #Jharkhand #PlasticFree ' +
        '#VocalForLocal',
    },
    {
      platform: 'WhatsApp Business',
      text:
        'नमस्ते! 🙏 बरियातू की हस्तनिर्मित बांस की टोकरी अब उपलब्ध है — ₹799। पूरी तरह ' +
        'प्राकृतिक, प्लास्टिक-मुक्त। थोक ऑर्डर पर विशेष छूट।',
    },
    {
      platform: 'Facebook',
      text:
        'Seven generations of bamboo weaving, now available across India. Our fruit baskets ' +
        'are made from a single season of Kanak Kaich bamboo and finished without varnish or ' +
        'dye. ₹799 — free delivery through India Post.',
    },
  ],
};

/** A second phrasing of the description, for the Rewrite button offline. */
export const REWRITTEN_DESCRIPTION =
  'Hand-split, soaked and coiled over three days from post-monsoon Kanak Kaich bamboo — the ' +
  'season when the culm is hardest and the weave holds longest. Deep enough for a week of ' +
  'fruit, ventilated so nothing sweats, and finished with a food-safe sun cure rather than ' +
  'varnish. Plastic-free, and made entirely by one pair of hands in Bariyatu, Jharkhand.';
