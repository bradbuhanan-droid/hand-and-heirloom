/*
 * Hand & Heirloom Co. — site content.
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
  "Channel & Tufting", "Slipcovers", "Contract & Yacht", "Wood Refinishing"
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

/* ---------------------------------------------------------------
 * Photos and client reviews.
 * Each artisan has two sets of photos:
 *   process — workmanship: hands at the bench, the craft in progress
 *   gallery — finished pieces
 * Placeholder photos are linked from Unsplash (free license). To give an
 * artisan their own photos, set them on that artisan above, e.g.
 *   process: [{ src: "images/moreau-bench-1.jpg", caption: "Re-tying springs" }]
 *   gallery: [{ src: "images/moreau-1.jpg", caption: "Louis XV bergère" }]
 * On the live site, artisans upload both sets from their account.
 * ------------------------------------------------------------- */
const unsplash = (id, w = 1600) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;

// Workmanship: the craft in progress.
HH.processPool = [
  ["1682718619781-252f23e21132", "Recovering a club chair in leather"],
  ["1793502618517-e888f447ee42", "Cutting a leather hide by hand"],
  ["1568288796918-03e7d93306bd", "Hand-stitching with needle and linen thread"],
  ["1773511237767-0e324389922a", "Sewing seams in natural linen"],
  ["1779031242480-b3ee36ff9d02", "Shaping a frame rail with a hand plane"],
  ["1772291320136-7bfb40006088", "Finishing a seam by hand"],
  ["1712171984469-656cb869d45b", "Rubbing in an oil finish"],
  ["1517840545241-b491010a8af4", "Sewing a teal velvet cover"],
  ["1497219055242-93359eeed651", "Carving show-wood detail with a chisel"],
  ["1606501126768-b78d4569d3f9", "Topstitching at the machine"],
  ["1779031242456-c2ca2458e8c3", "Truing a chair frame by hand"],
  ["1788296817269-8df0458ab799", "The bench in morning light"],
  ["1762803841519-25bb12e01579", "A frame stripped back to the wood"]
].map(([id, caption]) => ({ src: unsplash(id), caption }));

// Finished pieces.
HH.photoPool = [
  ["1573866926487-a1865558a9cf", "Chesterfield sofa, hand-rubbed leather"],
  ["1763979628017-ea650631b0be", "Deep-button tufting, oxblood leather"],
  ["1794741169432-d3a7df245267", "Carved armchair, re-seated in leather"],
  ["1567538096630-e0c55bd6374c", "Tufted ivory leather chair"],
  ["1567538096621-38d2284b23ff", "Tufted bergère in natural linen"],
  ["1771876499965-72f0a702c45a", "Antique settee in teal velvet"],
  ["1792269244087-57f1eb3b714d", "Pair of sofas in charcoal velvet"],
  ["1780245994710-57d257faa5b9", "Chaise longue in crimson velvet"],
  ["1760611519426-541dfb7fd5a0", "Wingback in red silk damask"],
  ["1790163087760-2f1fa7d7207d", "Wingback in saffron wool"],
  ["1685612213152-b995e1641013", "Vintage lounge chair, moss wool"],
  ["1581325368274-24798f7da015", "Side chair, green leather seat"],
  ["1769142218868-a7c6d52c197e", "Buttoned corduroy, detail"],
  ["1785611715858-36d9ba1f5293", "Tufted leather, hand-finished"],
  ["1787496994082-5e8cc6312408", "Reading chair in ivory bouclé"],
  ["1769812343786-c8cdbd73f3cd", "Tufted sofas in bottle-green leather"]
].map(([id, caption]) => ({ src: unsplash(id), caption }));

HH.reviewPool = [
  ["Eleanor V.", "1920s wingback", "It was my father's chair. When it came home it held me exactly the way it held him. I cried, and I'm not ashamed of it."],
  ["Marcus T.", "Chesterfield sofa", "Every button perfectly seated. The leather smells like a library. Worth every week of the wait."],
  ["Priya S.", "Pair of slipper chairs", "They found the original springs could be saved and told me so, which saved me money. Honest and extraordinary."],
  ["Jonathan & Claire R.", "Dining chairs (set of 8)", "Eight chairs, and every one matches to the millimetre. Our dinner guests keep asking who did them."],
  ["Helena W.", "Louis XVI bergère", "They treated a two-hundred-year-old frame with more care than I would have. The provenance card is framed in our hall."],
  ["David K.", "Mid-century lounge chair", "Original-spec foam and the most precise welting I have ever seen. It looks exactly as it did in 1958."],
  ["Sofia M.", "Velvet chaise", "The collection and delivery were seamless. They placed it, unwrapped it, and even took the packaging away."],
  ["Robert H.", "Leather club chairs", "Hand-stitched, hand-finished, and they look better than new. They look like they have always been ours."],
  ["Amara O.", "Grandmother's settee", "I sent photos with a long letter about my grandmother. They read every word. You can feel it in the result."],
  ["Thomas B.", "Channel-back sofa", "Impossibly clean lines. My designer, who is hard to impress, was impressed."],
  ["Isabelle F.", "Antique fauteuil", "They advised against the fabric I'd chosen, gently, and they were right. It's perfect."],
  ["Charles N.", "Yacht saloon seating", "Survived a full season of sun and salt without a mark. Beautiful and practical."]
];

// Sample studios that also refinish frames and wood.
["moreau", "whitfield", "marchetti", "vanterpool", "beaumont"].forEach((id) => {
  const a = HH.artisans.find((x) => x.id === id);
  if (a && !a.specialties.includes("Wood Refinishing")) a.specialties.push("Wood Refinishing");
});

const reviewMonths = ["Nov 2026", "Oct 2026", "Sep 2026", "Aug 2026", "Jun 2026", "Apr 2026"];
HH.artisans.forEach((a, i) => {
  if (!a.gallery) {
    a.gallery = [0, 1, 2, 3, 4, 5].map((k) => HH.photoPool[(i * 3 + k * 5) % HH.photoPool.length]);
  }
  if (!a.process) {
    a.process = [0, 1, 2, 3, 4].map((k) => HH.processPool[(i * 2 + k * 3) % HH.processPool.length]);
  }
  if (!a.reviews) {
    a.reviews = [0, 1, 2].map((k) => {
      const [author, piece, text] = HH.reviewPool[(i * 2 + k * 5) % HH.reviewPool.length];
      return { author, piece, text, rating: k === 2 && i % 3 === 0 ? 4 : 5, date: reviewMonths[(i + k) % reviewMonths.length] };
    });
  }
});
