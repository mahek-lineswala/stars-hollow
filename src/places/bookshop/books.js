// Curated shelves for Stars Hollow Books. Blurbs are written for this game.
// `subject` is the Open Library subject used for live "more like this" picks.
export const SECTIONS = [
  { id: 'classics', name: 'Classics', subject: 'classics', intro: 'The back wall, floor to ceiling. Ladder optional, enthusiasm mandatory.', books: [
    { t: 'Pride and Prejudice', a: 'Jane Austen', y: 1813, b: 'Two sharp-tongued people misjudge each other magnificently. The original slow burn, and still the funniest.' },
    { t: 'Jane Eyre', a: 'Charlotte Brontë', y: 1847, b: 'An orphan governess with a spine of steel, a brooding employer and a very suspicious attic.' },
    { t: 'Little Women', a: 'Louisa May Alcott', y: 1868, b: 'Four sisters, one cozy house, a lot of winters. Opens on Christmas, which makes it required reading tonight.' },
    { t: 'A Christmas Carol', a: 'Charles Dickens', y: 1843, b: 'One miser, three ghosts, one very long night. Short enough to finish before the cocoa gets cold.' },
    { t: 'Wuthering Heights', a: 'Emily Brontë', y: 1847, b: 'Love as a moorland storm. Everybody is terrible and you cannot look away.' },
    { t: 'Anna Karenina', a: 'Leo Tolstoy', y: 1878, b: 'Trains, ballrooms, a marriage coming apart and a farmer finding meaning in a hayfield. Huge, and worth it.' },
    { t: 'Great Expectations', a: 'Charles Dickens', y: 1861, b: 'A boy, a convict, a jilted bride who stopped all the clocks. Dickens at his strangest and best.' },
    { t: 'Middlemarch', a: 'George Eliot', y: 1871, b: 'A whole English town, seen with enormous kindness. The kind of book people reread every few years.' },
    { t: 'Madame Bovary', a: 'Gustave Flaubert', y: 1857, b: 'A woman who read too many romances tries to live in one. Precise, sad and beautifully written.' },
    { t: 'The Count of Monte Cristo', a: 'Alexandre Dumas', y: 1844, b: 'Wrongly imprisoned, he escapes, finds a treasure and plans the most patient revenge in fiction.' },
    { t: 'Moby-Dick', a: 'Herman Melville', y: 1851, b: 'A captain, a whale and an entire chapter about the colour white. Weird, wonderful and very wet.' },
    { t: 'Crime and Punishment', a: 'Fyodor Dostoevsky', y: 1866, b: 'A student commits a murder to prove a theory and then has to live inside his own head.' },
    { t: 'Persuasion', a: 'Jane Austen', y: 1817, b: 'Second chances, eight years later. Contains the best love letter ever written.' },
    { t: 'Frankenstein', a: 'Mary Shelley', y: 1818, b: 'Written by a teenager on a dare. The monster is the most sympathetic person in it.' },
  ] },
  { id: 'fiction', name: 'Fiction & Literature', subject: 'literary_fiction', intro: 'Modern classics and the books people argue about at dinner.', books: [
    { t: 'The Age of Innocence', a: 'Edith Wharton', y: 1920, b: 'Old New York society, a man trapped by good manners and the woman who makes him want to escape.' },
    { t: 'The Great Gatsby', a: 'F. Scott Fitzgerald', y: 1925, b: 'Parties, a green light across the bay and a man who believes he can repeat the past.' },
    { t: 'Mrs Dalloway', a: 'Virginia Woolf', y: 1925, b: 'One June day in London, a party and everything everyone is thinking while they get ready for it.' },
    { t: 'Rebecca', a: 'Daphne du Maurier', y: 1938, b: 'A new bride, a grand house and the dead first wife who still seems to run it.' },
    { t: 'The Bell Jar', a: 'Sylvia Plath', y: 1963, b: 'A brilliant young woman in New York, and the slow fog that settles over her. Honest and razor-sharp.' },
    { t: 'To Kill a Mockingbird', a: 'Harper Lee', y: 1960, b: 'A childhood summer in Alabama, and a father who does the right thing when it costs him.' },
    { t: 'The Catcher in the Rye', a: 'J. D. Salinger', y: 1951, b: 'A teenager wanders New York for three days, allergic to everything phony.' },
    { t: 'East of Eden', a: 'John Steinbeck', y: 1952, b: 'Two families, three generations and the Cain and Abel story retold in California valleys.' },
  ] },
  { id: 'mystery', name: 'Mystery & Crime', subject: 'mystery_and_detective_stories', intro: 'Locked rooms, poisoned teacups and detectives with excellent moustaches.', books: [
    { t: 'The Hound of the Baskervilles', a: 'Arthur Conan Doyle', y: 1902, b: 'A family curse, a fog-bound moor and Holmes at his most dramatic.' },
    { t: 'The Moonstone', a: 'Wilkie Collins', y: 1868, b: 'A cursed diamond vanishes from a country house. Often called the first detective novel.' },
    { t: 'The Murder of Roger Ackroyd', a: 'Agatha Christie', y: 1926, b: 'A village murder with a twist so famous people still argue about whether it was fair.' },
    { t: 'The Maltese Falcon', a: 'Dashiell Hammett', y: 1930, b: 'A private eye, a black bird statue and nobody telling the truth. Hardboiled and stylish.' },
    { t: 'The Big Sleep', a: 'Raymond Chandler', y: 1939, b: 'Marlowe in rainy Los Angeles. You read it for the sentences more than the plot.' },
    { t: 'Murder on the Orient Express', a: 'Agatha Christie', y: 1934, b: 'A train stuck in the snow, a body in a locked compartment. Perfect for a snowy night.' },
  ] },
  { id: 'poetry', name: 'Poetry & Plays', subject: 'poetry', intro: 'Short lines, big feelings, and everything Shakespeare ever wrote.', books: [
    { t: 'Hamlet', a: 'William Shakespeare', y: 1603, b: 'A prince, a ghost and the most famous bout of indecision in literature.' },
    { t: 'Leaves of Grass', a: 'Walt Whitman', y: 1855, b: 'Huge, generous poems that try to hold all of America in one breath.' },
    { t: 'Poems', a: 'Emily Dickinson', y: 1890, b: 'Small, strange, dashing poems about death, bees and the slant of winter light.' },
    { t: 'The Importance of Being Earnest', a: 'Oscar Wilde', y: 1895, b: 'Mistaken identities, cucumber sandwiches and a handbag. Every line is a joke.' },
    { t: 'A Midsummer Night’s Dream', a: 'William Shakespeare', y: 1600, b: 'Lovers in a forest, meddling fairies and a man turned into a donkey. Pure fun.' },
    { t: 'Our Town', a: 'Thornton Wilder', y: 1938, b: 'A small New England town, its ordinary days and why they matter. Very Stars Hollow.' },
  ] },
  { id: 'children', name: "Children's Corner", subject: 'juvenile_fiction', intro: 'Low shelves, beanbags and books that are not only for children.', books: [
    { t: 'Anne of Green Gables', a: 'L. M. Montgomery', y: 1908, b: 'A talkative red-haired orphan arrives on Prince Edward Island and charms everybody, eventually.' },
    { t: 'The Secret Garden', a: 'Frances Hodgson Burnett', y: 1911, b: 'A locked garden, a lonely girl and a lot of things slowly coming back to life.' },
    { t: 'Alice’s Adventures in Wonderland', a: 'Lewis Carroll', y: 1865, b: 'Down the rabbit hole into a world of riddles, tea parties and very rude flowers.' },
    { t: 'The Wind in the Willows', a: 'Kenneth Grahame', y: 1908, b: 'Mole, Rat, Badger and a disastrously enthusiastic Toad. Riverbank coziness at its best.' },
    { t: 'Peter Pan', a: 'J. M. Barrie', y: 1911, b: 'The boy who will not grow up, a lost-boys hideout and a crocodile that ticks.' },
    { t: 'Heidi', a: 'Johanna Spyri', y: 1881, b: 'A little girl, her gruff grandfather and the Alps. Pairs well with hot milk.' },
  ] },
  { id: 'history', name: 'History & Ideas', subject: 'history', intro: 'True stories, big thinkers and a surprising number of maps.', books: [
    { t: 'Walden', a: 'Henry David Thoreau', y: 1854, b: 'Two years in a cabin by a pond, thinking about how to live simply. Very New England.' },
    { t: 'A Room of One’s Own', a: 'Virginia Woolf', y: 1929, b: 'Why a writer needs money and a room with a lock. Witty, angry and still relevant.' },
    { t: 'The Diary of a Young Girl', a: 'Anne Frank', y: 1947, b: 'Two years in hiding, written with humour and honesty by a girl who wanted to be a writer.' },
    { t: 'Meditations', a: 'Marcus Aurelius', y: 180, b: 'An emperor’s private notes to himself on staying calm. Surprisingly useful during holiday shopping.' },
    { t: 'The Souls of Black Folk', a: 'W. E. B. Du Bois', y: 1903, b: 'Essays on history, music and identity that changed how America talked about race.' },
  ] },
  { id: 'love', name: 'Love Stories', subject: 'love_stories', intro: 'Swoons, yearning and at least one dramatic walk in the rain.', books: [
    { t: 'Emma', a: 'Jane Austen', y: 1815, b: 'A matchmaker who is wrong about absolutely everything, including herself.' },
    { t: 'North and South', a: 'Elizabeth Gaskell', y: 1855, b: 'A southern girl, a northern mill owner and a lot of arguing that turns into something else.' },
    { t: 'A Room with a View', a: 'E. M. Forster', y: 1908, b: 'Florence, a kiss in a field of violets and a young woman deciding to be honest.' },
    { t: 'Sense and Sensibility', a: 'Jane Austen', y: 1811, b: 'Two sisters, one ruled by her head, one by her heart, both in trouble.' },
    { t: 'Cyrano de Bergerac', a: 'Edmond Rostand', y: 1897, b: 'A poet with a big nose writes love letters for a handsome friend. Heartbreaking and funny.' },
  ] },
  { id: 'holiday', name: 'Holiday Reads', subject: 'christmas', intro: 'The table by the door, stacked with snowy, cozy, December books.', books: [
    { t: 'A Christmas Carol', a: 'Charles Dickens', y: 1843, b: 'The ghost story everyone reads in December. Bah, humbug, and then joy.' },
    { t: 'The Gift of the Magi', a: 'O. Henry', y: 1905, b: 'A poor young couple, two secret gifts and a twist. Takes ten minutes; stays for years.' },
    { t: 'Little Women', a: 'Louisa May Alcott', y: 1868, b: '“Christmas won’t be Christmas without any presents,” and then a lot of warmth.' },
    { t: 'The Nutcracker and the Mouse King', a: 'E. T. A. Hoffmann', y: 1816, b: 'The strange, dark original behind the ballet. Toys at war on Christmas Eve.' },
    { t: 'The Snow Queen', a: 'Hans Christian Andersen', y: 1844, b: 'A splinter of an evil mirror, a frozen heart and a girl who walks to the end of the world.' },
  ] },
  { id: 'staff', name: 'Staff Picks', subject: 'fiction', intro: 'Hand-written cards, strong opinions. The staff will fight you about these.', books: [
    { t: 'Middlemarch', a: 'George Eliot', y: 1871, b: '“If you only read one enormous Victorian novel this winter, make it this one.”' },
    { t: 'Rebecca', a: 'Daphne du Maurier', y: 1938, b: '“Read the first line and try to put it down. You can’t.”' },
    { t: 'Anne of Green Gables', a: 'L. M. Montgomery', y: 1908, b: '“For anyone who talks too much and feels everything. So, all of us.”' },
    { t: 'The Count of Monte Cristo', a: 'Alexandre Dumas', y: 1844, b: '“1,200 pages and somehow too short.”' },
    { t: 'Our Town', a: 'Thornton Wilder', y: 1938, b: '“Small town, big heart. You will cry at the end. Bring tissues.”' },
  ] },
];
export const MOODS = [
  { label: 'Something cozy', ids: ['Little Women', 'Anne of Green Gables', 'The Wind in the Willows', 'Emma'] },
  { label: 'A good cry', ids: ['Our Town', 'The Gift of the Magi', 'Anna Karenina', 'Cyrano de Bergerac'] },
  { label: 'A mystery for tonight', ids: ['Murder on the Orient Express', 'The Hound of the Baskervilles', 'Rebecca', 'The Moonstone'] },
  { label: 'Something big to get lost in', ids: ['The Count of Monte Cristo', 'Middlemarch', 'East of Eden', 'Anna Karenina'] },
  { label: 'Short and sweet', ids: ['A Christmas Carol', 'The Gift of the Magi', 'The Importance of Being Earnest', 'Peter Pan'] },
];
export function findBook(title) { for (const s of SECTIONS) { const b = s.books.find(x => x.t === title); if (b) return { section: s, book: b }; } return null; }

// Turn whatever the player types ("something sad", "jane austen", "snowy mystery") into a book title.
const MOOD_WORDS = [
  [/cozy|cosy|comfort|warm|wholesome|happy|cute|feel.?good|soft|sweet/, () => MOODS[0].ids],
  [/cry|sad|tear|heartbr|emotional|grief|melanchol/, () => MOODS[1].ids],
  [/myster|murder|detective|crime|whodunit|thrill|spook|scary|ghost|creepy|dark/, () => sec('mystery')],
  [/long|big|epic|chunky|huge|lose myself|get lost/, () => MOODS[3].ids],
  [/short|quick|small|novella|tonight|one.?sitting/, () => MOODS[4].ids],
  [/love|romance|romantic|swoon|kiss|date/, () => sec('love')],
  [/kid|child|young|fairy|magic|fantasy|whims/, () => sec('children')],
  [/poem|poet|play|shakespeare|theat|drama/, () => sec('poetry')],
  [/christmas|holiday|winter|snow|festive|december|santa/, () => sec('holiday')],
  [/history|true|real|essay|philosoph|think|idea|nonfiction|non-fiction/, () => sec('history')],
  [/classic|old|victorian|russian/, () => sec('classics')],
  [/modern|american|literary/, () => sec('fiction')],
];
const sec = id => SECTIONS.find(s => s.id === id).books.map(b => b.t);
export function matchRequest(text) {
  const q = text.toLowerCase(), words = q.split(/[^a-z']+/).filter(w => w.length > 2);
  let best = null, score = 0;
  for (const s of SECTIONS) for (const b of s.books) {
    const hay = (b.t + ' ' + b.a).toLowerCase(); let sc = 0;
    for (const w of words) { if (hay.includes(w)) sc += 3; else if (b.b.toLowerCase().includes(w)) sc += 1; }
    if (sc > score) { score = sc; best = b.t; }
  }
  if (score >= 3) return best;
  for (const [re, list] of MOOD_WORDS) if (re.test(q)) { const l = list(); return l[Math.floor(Math.random() * l.length)]; }
  return score >= 2 ? best : null;
}
