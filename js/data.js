/*
 * Hand & Heirloom — site content.
 * Edit this file directly on GitHub to add or change artisans, cities and
 * sample commissions. Every artisan below is a fictional placeholder.
 */

window.HH = {};

/* Cities we serve. zip = 3-digit ZIP prefixes that map to this city. */
HH.metros = [
  { key: "nyc",  name: "New York",       lat: 40.7128, lng: -74.0060, zip: ["100-104", "110-119", "070-079"] },
  { key: "bos",  name: "Boston",         lat: 42.3601, lng: -71.0589, zip: ["010-027"] },
  { key: "phl",  name: "Philadelphia",   lat: 39.9526, lng: -75.1652, zip: ["080-086", "189-196"] },
  { key: "dc",   name: "Washington, DC", lat: 38.9072, lng: -77.0369, zip: ["200-212", "220-224"] },
  { key: "chs",  name: "Charleston",     lat: 32.7765, lng: -79.9311, zip: ["290-299"] },
  { key: "atl",  name: "Atlanta",        lat: 33.7490, lng: -84.3880, zip: ["300-319"] },
  { key: "mia",  name: "Miami",          lat: 25.7617, lng: -80.1918, zip: ["320-349"] },
  { key: "nsh",  name: "Nashville",      lat: 36.1627, lng: -86.7816, zip: ["370-385"] },
  { key: "chi",  name: "Chicago",        lat: 41.8781, lng: -87.6298, zip: ["600-629", "460-479"] },
  { key: "dal",  name: "Dallas",         lat: 32.7767, lng: -96.7970, zip: ["750-769"] },
  { key: "hou",  name: "Houston",        lat: 29.7604, lng: -95.3698, zip: ["770-799"] },
  { key: "den",  name: "Denver",         lat: 39.7392, lng: -104.9903, zip: ["800-831"] },
  { key: "phx",  name: "Scottsdale",     lat: 33.4942, lng: -111.9261, zip: ["850-865"] },
  { key: "la",   name: "Los Angeles",    lat: 34.0522, lng: -118.2437, zip: ["900-935"] },
  { key: "sf",   name: "San Francisco",  lat: 37.7749, lng: -122.4194, zip: ["936-961"] },
  { key: "sea",  name: "Seattle",        lat: 47.6062, lng: -122.3321, zip: ["970-994"] }
];

HH.specialties = [
  "Antique & Period", "Mid-Century Modern", "Leather", "Hand-Tied Springs",
  "Channel & Tufting", "Slipcovers", "Contract & Yacht"
];

HH.artisans = [
  {
    id: "moreau", name: "Lucien Moreau", studio: "Atelier Moreau", metro: "chs",
    city: "Charleston, SC", lat: 32.79, lng: -79.94, since: 1988, leadWeeks: 10,
    rating: 4.98, pieces: 1140, fabric: "f-leather",
    specialties: ["Antique & Period", "Leather", "Hand-Tied Springs"],
    bio: "Trained in Lyon under a family of tapissiers, Lucien restores eighteenth- and nineteenth-century frames using horsehair, coir and eight-way hand-tied springs — exactly as they were first built."
  },
  {
    id: "okafor", name: "Adaeze Okafor", studio: "Okafor & Daughters", metro: "nyc",
    city: "Brooklyn, NY", lat: 40.68, lng: -73.97, since: 2001, leadWeeks: 8,
    rating: 4.97, pieces: 860, fabric: "f-velvet",
    specialties: ["Channel & Tufting", "Mid-Century Modern", "Antique & Period"],
    bio: "A second-generation studio known for immaculate deep-button tufting and channel backs. Adaeze's work sits in collections from Tribeca lofts to Hudson Valley estates."
  },
  {
    id: "lindqvist", name: "Henrik Lindqvist", studio: "Lindqvist Upholstery", metro: "sea",
    city: "Seattle, WA", lat: 47.65, lng: -122.35, since: 1995, leadWeeks: 7,
    rating: 4.95, pieces: 720, fabric: "f-linen",
    specialties: ["Mid-Century Modern", "Slipcovers", "Leather"],
    bio: "Scandinavian and American modern pieces are Henrik's quiet obsession — Wegner, Juhl, Risom — restored with original-spec foams, webbing and wool."
  },
  {
    id: "castellanos", name: "Marisol Castellanos", studio: "Casa Castellanos", metro: "la",
    city: "Pasadena, CA", lat: 34.15, lng: -118.14, since: 1992, leadWeeks: 9,
    rating: 4.99, pieces: 1310, fabric: "f-mohair",
    specialties: ["Antique & Period", "Channel & Tufting", "Leather"],
    bio: "From Spanish Revival armchairs to Hollywood Regency sofas, Marisol's studio has quietly restored pieces for three generations of Los Angeles families."
  },
  {
    id: "whitfield", name: "James Whitfield", studio: "Whitfield & Sons", metro: "bos",
    city: "Beacon Hill, Boston", lat: 42.36, lng: -71.07, since: 1979, leadWeeks: 12,
    rating: 4.96, pieces: 1580, fabric: "f-damask",
    specialties: ["Antique & Period", "Hand-Tied Springs"],
    bio: "Federal and Colonial furniture, restored with museum-grade reversibility. Whitfield & Sons has consulted for historic houses throughout New England."
  },
  {
    id: "nakamura", name: "Keiko Nakamura", studio: "Studio Nakamura", metro: "sf",
    city: "San Francisco, CA", lat: 37.76, lng: -122.41, since: 2006, leadWeeks: 6,
    rating: 4.97, pieces: 540, fabric: "f-boucle",
    specialties: ["Mid-Century Modern", "Channel & Tufting", "Slipcovers"],
    bio: "Precise, architectural upholstery. Keiko is a favorite of Bay Area designers for bouclé, channelled curves and impossibly clean welt lines."
  },
  {
    id: "beaumont", name: "Claire Beaumont", studio: "Beaumont Tapisserie", metro: "atl",
    city: "Buckhead, Atlanta", lat: 33.84, lng: -84.38, since: 1998, leadWeeks: 8,
    rating: 4.94, pieces: 910, fabric: "f-sage",
    specialties: ["Antique & Period", "Slipcovers", "Hand-Tied Springs"],
    bio: "Southern heirlooms — settees, slipper chairs, dining sets — brought back with hand-sewn edge rolls and fabrics sourced from French and Belgian mills."
  },
  {
    id: "reyes", name: "Tomás Reyes", studio: "Reyes Leatherworks", metro: "dal",
    city: "Dallas, TX", lat: 32.80, lng: -96.80, since: 1990, leadWeeks: 9,
    rating: 4.96, pieces: 980, fabric: "f-leather",
    specialties: ["Leather", "Channel & Tufting", "Contract & Yacht"],
    bio: "Full-grain and aniline leather specialist. Chesterfields, club chairs and private-aviation seating, hand-stitched and hand-finished."
  },
  {
    id: "abernathy", name: "Ruth Abernathy", studio: "The Abernathy Workroom", metro: "nsh",
    city: "Nashville, TN", lat: 36.15, lng: -86.80, since: 1985, leadWeeks: 10,
    rating: 4.98, pieces: 1220, fabric: "f-velvet",
    specialties: ["Antique & Period", "Hand-Tied Springs", "Channel & Tufting"],
    bio: "Ruth learned the trade from her grandfather and still builds every seat by hand. Her waiting list is long — and worth it."
  },
  {
    id: "delacroix", name: "Philippe Delacroix", studio: "Maison Delacroix", metro: "mia",
    city: "Coral Gables, FL", lat: 25.72, lng: -80.27, since: 1997, leadWeeks: 7,
    rating: 4.93, pieces: 690, fabric: "f-navy",
    specialties: ["Contract & Yacht", "Mid-Century Modern", "Leather"],
    bio: "Marine-grade craftsmanship for yachts and oceanfront homes — sun- and salt-resistant performance fabrics that still feel like silk."
  },
  {
    id: "harrow", name: "Eleanor Harrow", studio: "Harrow & Hide", metro: "chi",
    city: "Lincoln Park, Chicago", lat: 41.92, lng: -87.65, since: 2003, leadWeeks: 8,
    rating: 4.95, pieces: 640, fabric: "f-mohair",
    specialties: ["Mid-Century Modern", "Leather", "Channel & Tufting"],
    bio: "Prairie School and Chicago modern pieces, plus a deep library of mohair, wool and leather sourced from mills she visits each year."
  },
  {
    id: "sorensen", name: "Anders Sørensen", studio: "Sørensen Atelier", metro: "den",
    city: "Denver, CO", lat: 39.73, lng: -104.98, since: 2009, leadWeeks: 6,
    rating: 4.94, pieces: 410, fabric: "f-linen",
    specialties: ["Mid-Century Modern", "Slipcovers"],
    bio: "Mountain-modern homes, restored with natural latex, wool batting and linen — no synthetic foams, ever."
  },
  {
    id: "vanterpool", name: "Grace Vanterpool", studio: "Vanterpool Fine Upholstery", metro: "dc",
    city: "Georgetown, DC", lat: 38.91, lng: -77.06, since: 1993, leadWeeks: 11,
    rating: 4.97, pieces: 1030, fabric: "f-damask",
    specialties: ["Antique & Period", "Channel & Tufting", "Hand-Tied Springs"],
    bio: "Diplomatic residences and Georgetown townhouses trust Grace with period pieces that demand discretion as much as skill."
  },
  {
    id: "marchetti", name: "Paolo Marchetti", studio: "Marchetti Bottega", metro: "phl",
    city: "Philadelphia, PA", lat: 39.95, lng: -75.17, since: 1987, leadWeeks: 9,
    rating: 4.96, pieces: 1170, fabric: "f-sage",
    specialties: ["Antique & Period", "Leather", "Slipcovers"],
    bio: "Fourth-generation bottega. Paolo's family brought the trade from Florence; he still uses his great-grandfather's regulators and stuffing irons."
  },
  {
    id: "ashby", name: "Celeste Ashby", studio: "Ashby Interiors Workroom", metro: "hou",
    city: "River Oaks, Houston", lat: 29.75, lng: -95.42, since: 2000, leadWeeks: 7,
    rating: 4.92, pieces: 760, fabric: "f-velvet",
    specialties: ["Channel & Tufting", "Contract & Yacht", "Slipcovers"],
    bio: "Designer-trade workroom for Houston's finest interiors: banquettes, headboards, and statement sofas with couture-level finishing."
  },
  {
    id: "redfeather", name: "Daniel Redfeather", studio: "Redfeather Studio", metro: "phx",
    city: "Scottsdale, AZ", lat: 33.50, lng: -111.92, since: 2004, leadWeeks: 6,
    rating: 4.95, pieces: 520, fabric: "f-leather",
    specialties: ["Leather", "Mid-Century Modern"],
    bio: "Desert-modern and Western pieces in saddle leather and hand-woven textiles, built to thrive in dry heat for decades."
  }
];

/* Sample commissions for the Commission Journal (tracker). */
HH.commissions = {
  "HH-2041": {
    piece: "1920s Chesterfield wingback",
    artisan: "moreau", eta: "December 18",
    steps: [
      { label: "Commission confirmed", date: "Oct 2", state: "done" },
      { label: "White-glove collection — Mount Pleasant, SC", date: "Oct 9", state: "done" },
      { label: "Arrived at Atelier Moreau", date: "Oct 9", state: "done" },
      { label: "Frame restored, springs hand-tied", date: "Nov 14", state: "done" },
      { label: "Leather cut and hand-stitched", date: "In progress", state: "now" },
      { label: "Final inspection & provenance card", date: "Est. Dec 12", state: "todo" },
      { label: "Delivered and placed", date: "Est. Dec 18", state: "todo" }
    ]
  },
  "HH-1187": {
    piece: "Pair of Hans Wegner wing chairs",
    artisan: "lindqvist", eta: "December 4",
    steps: [
      { label: "Commission confirmed", date: "Sep 20", state: "done" },
      { label: "Museum crate built — Portland, OR", date: "Sep 26", state: "done" },
      { label: "Arrived at Lindqvist Upholstery", date: "Sep 28", state: "done" },
      { label: "Original-spec webbing & latex", date: "Oct 30", state: "done" },
      { label: "Wool upholstery complete", date: "Nov 21", state: "done" },
      { label: "In transit — air-ride freight", date: "Today", state: "now" },
      { label: "Delivered and placed", date: "Est. Dec 4", state: "todo" }
    ]
  }
};
