import { StoryDef } from '../types/typing';

// 16 short, wholesome stories tailored for ages 7-8 (Grade 2-3 reading level),
// adapted from public-domain fables & classics (Aesop for Children 1919,
// Beatrix Potter 1902, Thornton W. Burgess 1910, and classic folk tales).
// All strings use plain ASCII punctuation so every character is easy to type.
export const STORIES: StoryDef[] = [
  {
    id: 'home_row_meadow',
    title: 'Home Row Meadow',
    source: 'Original Starter Story',
    stage: 1,
    stageName: 'Home Row Bumps',
    focusKeys: 'a s d f j k l',
    targetWpm: 10,
    ageNote: 'Ages 7-8 • Stage 1',
    tip: 'Rest your index fingers on the little bumps on F and J!',
    coverColor: '#86efac',
    emoji: '🌱',
    pages: [
      'a lad asks dad as a dad adds a salad.',
      'a sad lad falls; dad calls all lads.',
      'a lad has a flask as a lass has a salad.',
      'all fall as a dad asks a glad lad.'
    ]
  },
  {
    id: 'the_salad_dash',
    title: 'The Salad Dash',
    source: 'Original Home Row Tale',
    stage: 2,
    stageName: 'Home Row + G & H',
    focusKeys: 'a s d f g h j k l',
    targetWpm: 12,
    ageNote: 'Ages 7-8 • Stage 2',
    tip: 'Stretch just your pointer fingers to tap G and H, then hop right back to F and J.',
    coverColor: '#fde047',
    emoji: '🥗',
    pages: [
      'a glad lad had a half salad dash.',
      'dad had a flash gag as a hag laughed.',
      'shaggy lads dash past a glad hall.',
      'hal had a glass as gag dad shall ask.'
    ]
  },
  {
    id: 'tortoise_and_hare',
    title: 'The Tortoise and the Hare',
    source: 'Aesop for Children (1919, Public Domain)',
    stage: 3,
    stageName: 'Top Row Magic',
    focusKeys: 'e i o r t u',
    targetWpm: 13,
    ageNote: 'Ages 7-8 • Stage 3',
    tip: 'Slow and smooth wins the race! Keep accuracy above 95% first.',
    coverColor: '#7dd3fc',
    emoji: '🐢',
    pages: [
      'A fast hare laughed at the slow little tortoise on the trail.',
      'Let us race to the oak tree, said the calm tortoise to the hare.',
      'The proud hare zoomed ahead and took a sunny nap in the soft grass.',
      'Step by step, the tortoise kept going and crossed the line first!'
    ]
  },
  {
    id: 'lion_and_mouse',
    title: 'The Lion and the Mouse',
    source: 'Aesop for Children (1919, Public Domain)',
    stage: 3,
    stageName: 'Top Row Friends',
    focusKeys: 'q w e r t y u i o p',
    targetWpm: 14,
    ageNote: 'Ages 7-8 • Stage 3',
    tip: 'Tap Space with your thumb right after every word without pausing too long.',
    coverColor: '#fca5a5',
    emoji: '🦁',
    pages: [
      'A tiny mouse ran over the nose of a sleeping golden lion.',
      'Please let me go, cried the mouse. One day I will help you too.',
      'The lion grinned and let the brave little mouse scurry home.',
      'Later, a hunter net caught the lion, and the mouse chewed him free!'
    ]
  },
  {
    id: 'crow_and_pitcher',
    title: 'The Crow and the Pitcher',
    source: 'Aesop for Children (1919, Public Domain)',
    stage: 4,
    stageName: 'Full Top Row',
    focusKeys: 'p o y w q',
    targetWpm: 14,
    ageNote: 'Ages 7-8 • Stage 4',
    tip: 'Keep your eyes on the story words instead of peeking down at the keys.',
    coverColor: '#c4b5fd',
    emoji: '🐦',
    pages: [
      'A thirsty crow found a tall clay pitcher with water near the bottom.',
      'She pushed her beak inside, yet the cool water sat too far down.',
      'Then the smart crow dropped smooth pebbles in, one tiny plop at a time.',
      'Up and up rose the water until the happy crow took a refreshing drink.'
    ]
  },
  {
    id: 'fox_and_crow',
    title: 'The Fox and the Crow',
    source: 'Aesop for Children (1919, Public Domain)',
    stage: 5,
    stageName: 'Bottom Row Reach',
    focusKeys: 'c v b n m',
    targetWpm: 15,
    ageNote: 'Ages 7-8 • Stage 5',
    tip: 'Curve your fingers gently like holding a soft bubble above the keys.',
    coverColor: '#fdba74',
    emoji: '🦊',
    pages: [
      'A clever crow perched on a high branch holding a yummy wedge of cheese.',
      'A sly fox spotted her snack and spoke in a very polite voice.',
      'Dear crow, you must have the finest singing voice in the whole forest!',
      'The crow opened her beak to caw, and down tumbled the cheese to the fox.'
    ]
  },
  {
    id: 'ant_and_grasshopper',
    title: 'The Ant and the Grasshopper',
    source: 'Aesop for Children (1919, Public Domain)',
    stage: 6,
    stageName: 'All Letters',
    focusKeys: 'z x j q v',
    targetWpm: 16,
    ageNote: 'Ages 7-8 • Stage 6',
    tip: 'Practice tricky bottom-corner letters like Z, X, and V with calm control.',
    coverColor: '#a7f3d0',
    emoji: '🐜',
    pages: [
      'All summer long, a busy ant hauled grain to his cozy underground home.',
      'A cheerful grasshopper played his fiddle and jumped in the warm sun.',
      'When chilly snow covered the meadow, the grasshopper felt very hungry.',
      'The kind ant shared warm soup and smiled. Next year, we will both plan!'
    ]
  },
  {
    id: 'peter_rabbit_garden',
    title: "Peter Rabbit's Garden Dash",
    source: 'Inspired by Beatrix Potter (1902, Public Domain)',
    stage: 7,
    stageName: 'Capitals & Shift',
    focusKeys: 'Shift + Capitals',
    targetWpm: 16,
    ageNote: 'Ages 7-8 • Stage 7',
    tip: 'Use the OPPOSITE pinky for Shift! Hold Right Shift for left-hand capitals.',
    coverColor: '#93c5fd',
    emoji: '🐰',
    pages: [
      'Flopsy, Mopsy, and Cotton-tail walked safely down the shady lane.',
      'Peter squeezed right under the wooden gate into Mr. McGregor garden.',
      'He nibbled crisp lettuce, sweet green beans, and bright red radishes.',
      'When Mr. McGregor shouted, Peter zoomed home and tucked into warm tea.'
    ]
  },
  {
    id: 'johnny_chuck_best_thing',
    title: 'Johnny Chuck Finds the Best Thing',
    source: 'Adapted from Thornton W. Burgess (1910, Public Domain)',
    stage: 7,
    stageName: 'Capitals & Names',
    focusKeys: 'Shift + Names',
    targetWpm: 17,
    ageNote: 'Ages 7-8 • Stage 7',
    tip: 'Breathe softly after each period and let your fingers float back home.',
    coverColor: '#bef264',
    emoji: '🌞',
    pages: [
      'Old Mother West Wind whispered that the Best Thing waited in the world.',
      'Johnny Chuck climbed the Green Meadows hill and peeked past the pines.',
      'He met Sammy Jay and Billy Mink searching near the Laughing Brook.',
      'At sunset, Johnny Chuck smiled. Home with happy friends is best of all!'
    ]
  },
  {
    id: 'boy_who_cried_wolf',
    title: 'The Boy Who Cried Wolf',
    source: 'Aesop for Children (1919, Public Domain)',
    stage: 8,
    stageName: 'Quotes & Dialogue',
    focusKeys: '", \', !, ?',
    targetWpm: 17,
    ageNote: 'Ages 7-8 • Stage 8',
    tip: 'Keep a steady drumbeat rhythm even when punctuation pops up!',
    coverColor: '#fca5a5',
    emoji: '🐺',
    pages: [
      'A bored shepherd boy yelled, "Wolf! A wolf is chasing the sheep!"',
      'Neighbors ran up the hill fast, yet they found no wolf at all.',
      'The boy played that same silly joke twice, and nobody liked it.',
      'When a real wolf finally crept near, honesty mattered most of all.'
    ]
  },
  {
    id: 'town_and_country_mouse',
    title: 'Town Mouse and Country Mouse',
    source: 'Aesop for Children (1919, Public Domain)',
    stage: 8,
    stageName: 'Comma & Rhythm',
    focusKeys: ', . \' "',
    targetWpm: 18,
    ageNote: 'Ages 7-8 • Stage 8',
    tip: 'Read one word ahead so your fingers always know what comes next.',
    coverColor: '#fcd34d',
    emoji: '🧀',
    pages: [
      'Country Mouse shared sweet berries, acorns, and warm wheat with his cousin.',
      '"Come see the fancy city feast!" said Town Mouse with a proud wink.',
      'They nibbled frosted cakes until two giant house dogs barked loudly!',
      '"No thanks," said Country Mouse. "Quiet peace beats scary treats."'
    ]
  },
  {
    id: 'little_red_hen',
    title: 'The Little Red Hen',
    source: 'Classic Folk Tale (Public Domain)',
    stage: 8,
    stageName: 'Dialogue Practice',
    focusKeys: '? " !',
    targetWpm: 18,
    ageNote: 'Ages 7-8 • Stage 8',
    tip: 'For question marks, hold Left Shift with your left pinky and tap / with your right pinky.',
    coverColor: '#f9a8d4',
    emoji: '🍞',
    pages: [
      'The Little Red Hen found bright gold grains of wheat near the barn.',
      '"Who will help me plant this wheat?" she asked her sleepy yard friends.',
      '"Not I," said the duck, the cat, and the pig. So she planted it herself.',
      'When warm bread smelled delicious, they learned that teamwork pays off!'
    ]
  },
  {
    id: 'three_little_pigs',
    title: 'The Three Little Pigs',
    source: 'Classic Folk Tale (Public Domain)',
    stage: 9,
    stageName: 'Numbers & Action',
    focusKeys: '1 2 3 4 5',
    targetWpm: 19,
    ageNote: 'Ages 7-8 • Stage 9',
    tip: 'Number keys are one row higher! Stretch gently and return home right away.',
    coverColor: '#f87171',
    emoji: '🏠',
    pages: [
      'Pig 1 built a straw hut in 10 minutes, then danced under the bright sky.',
      'Pig 2 stacked 25 sticks into a cabin with a creaky little front door.',
      'Pig 3 worked patiently with 300 sturdy red bricks and strong cement.',
      'When the Big Bad Wolf huffed and puffed, only house number 3 stood tall!'
    ]
  },
  {
    id: 'bremen_musicians',
    title: 'The Bremen Town Musicians',
    source: 'Brothers Grimm (1819, Public Domain)',
    stage: 9,
    stageName: 'Numbers & Counting',
    focusKeys: '1 2 3 4 6 8',
    targetWpm: 19,
    ageNote: 'Ages 7-8 • Stage 9',
    tip: 'Keep both wrists lightly lifted above the desk instead of leaning heavily.',
    coverColor: '#67e8f9',
    emoji: '🎵',
    pages: [
      '4 best friends marched to town: 1 donkey, 1 dog, 1 cat, and 1 rooster.',
      'They planned to play 6 joyful songs every evening in the town square.',
      'At midnight, all 4 stacked up by a glowing window and sang together!',
      'The surprised robbers fled at 8 miles per hour, leaving a cozy cottage.'
    ]
  },
  {
    id: 'reddy_fox_trick',
    title: "Reddy Fox's Meadow Trick",
    source: 'Adapted from Thornton W. Burgess (1910, Public Domain)',
    stage: 10,
    stageName: 'Speed Mastery',
    focusKeys: 'All Keys + Flow',
    targetWpm: 20,
    ageNote: 'Ages 7-8 • Stage 10',
    tip: 'Let your fingers glide smoothly in bigrams like th, er, in, and and.',
    coverColor: '#fb923c',
    emoji: '🌾',
    pages: [
      'Reddy Fox tiptoed across the frosty Green Meadows before sunrise.',
      'He wanted to outsmart Peter Rabbit right beside the Old Briar-patch.',
      "Clever Peter spotted Reddy's red tail waving behind a mossy stone wall.",
      '"Nice try, Reddy!" laughed Peter, hopping safely into the prickly vines.'
    ]
  },
  {
    id: 'sun_and_north_wind',
    title: 'The Sun and the North Wind',
    source: 'Aesop for Children (1919, Public Domain)',
    stage: 10,
    stageName: 'Champion Reader',
    focusKeys: 'All Keys + Speed',
    targetWpm: 22,
    ageNote: 'Ages 7-8 • Stage 10',
    tip: 'Sit tall with feet flat, eyes on the screen, and celebrate smooth steady typing!',
    coverColor: '#fde047',
    emoji: '☀️',
    pages: [
      'The North Wind and the bright Sun argued about who was stronger.',
      'They tested their strength on a traveler wearing a thick winter coat.',
      'The Wind blew fierce gusts, yet the traveler hugged his coat tighter.',
      'Then the Sun smiled warmly, and the traveler happily took off his coat!'
    ]
  },
  {
    id: 'bible_creation_light',
    title: 'Bible Story: God Made the Light',
    source: 'Genesis 1 (KJV, Public Domain) • Moral: God Made a Good World',
    stage: 3,
    stageName: 'Bible Stories & Virtues',
    focusKeys: 'All Home + Top Row',
    targetWpm: 13,
    ageNote: 'Ages 7-8 • Bible Story',
    tip: 'Moral: God made the whole world good—take good care of His creation!',
    coverColor: '#fde047',
    emoji: '🌅',
    pages: [
      'In the beginning God created the heaven and the earth.',
      'And God said, Let there be light: and there was light.',
      'God made the bright sun for the day and the glowing stars for the night.',
      'God saw every thing that he had made, and, behold, it was very good.'
    ]
  },
  {
    id: 'bible_good_shepherd',
    title: 'Bible Verse: The Good Shepherd',
    source: 'Psalm 23:1-4 (KJV, Public Domain) • Moral: Trust & Peace',
    stage: 4,
    stageName: 'Bible Stories & Virtues',
    focusKeys: 'Smooth Flow + Peace',
    targetWpm: 14,
    ageNote: 'Ages 7-8 • Bible Scripture',
    tip: 'Moral: You never have to be afraid because God watches over you like a caring shepherd.',
    coverColor: '#86efac',
    emoji: '🐑',
    pages: [
      'The LORD is my shepherd; I shall not want.',
      'He maketh me to lie down in green pastures: he leadeth me beside the still waters.',
      'He restoreth my soul: he leadeth me in the paths of righteousness for his name sake.',
      'I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.'
    ]
  },
  {
    id: 'bible_david_goliath',
    title: 'Bible Story: Brave Young David',
    source: '1 Samuel 17 (KJV, Public Domain) • Moral: Courage in God',
    stage: 5,
    stageName: 'Bible Stories & Virtues',
    focusKeys: 'Bottom Row + Courage',
    targetWpm: 15,
    ageNote: 'Ages 7-8 • Bible Story',
    tip: 'Moral: Even when you feel small, courage comes from trusting God!',
    coverColor: '#7dd3fc',
    emoji: '🛡️',
    pages: [
      'Young shepherd David brought bread and cheese to his brothers at camp.',
      'A giant named Goliath shouted every day and scared the whole army.',
      'David picked five smooth stones from the brook and trusted in the LORD.',
      'With faith and courage, little David stood tall and won the battle!'
    ]
  },
  {
    id: 'bible_good_samaritan',
    title: 'Bible Parable: The Good Samaritan',
    source: 'Luke 10:25-37 (KJV, Public Domain) • Moral: Love Your Neighbor',
    stage: 6,
    stageName: 'Bible Stories & Virtues',
    focusKeys: 'Kindness + Accuracy',
    targetWpm: 16,
    ageNote: 'Ages 7-8 • Bible Parable',
    tip: 'Moral: A true neighbor stops to show kindness to anyone who needs help.',
    coverColor: '#fca5a5',
    emoji: '❤️',
    pages: [
      'A traveler fell on a dusty road and was hurt and left all alone.',
      'Two busy men walked right past on the other side of the road.',
      'Then a kind Samaritan stopped, bandaged his hurts, and cared for him.',
      'Jesus teaches us to go and show that same loving kindness to everyone!'
    ]
  },
  {
    id: 'bible_daniel_lions',
    title: 'Bible Story: Daniel and the Lions',
    source: 'Daniel 6 (KJV, Public Domain) • Moral: Stay Faithful & Honest',
    stage: 7,
    stageName: 'Bible Stories & Virtues',
    focusKeys: 'Faithfulness + Rhythm',
    targetWpm: 17,
    ageNote: 'Ages 7-8 • Bible Story',
    tip: 'Moral: Keep doing what is right and honest even when it is hard!',
    coverColor: '#fdba74',
    emoji: '🦁',
    pages: [
      'Daniel worked honestly and prayed to God three times every single day.',
      'Unfair leaders made a bad law and threw brave Daniel into the lions den.',
      'All night long, God sent his angel to shut the hungry lions mouths.',
      'In the morning Daniel walked out safe, and everyone praised the living God!'
    ]
  },
  {
    id: 'bible_golden_rule',
    title: 'Bible Virtues: Golden Rule & Fruit of the Spirit',
    source: 'Matthew 7:12 & Galatians 5:22-23 (KJV, Public Domain) • Moral: Kindness & Self-Control',
    stage: 8,
    stageName: 'Bible Stories & Virtues',
    focusKeys: 'All Keys + Virtues',
    targetWpm: 18,
    ageNote: 'Ages 7-8 • Bible Scripture',
    tip: 'Moral: Treat others the way you want to be treated, with love, joy, peace, and patience.',
    coverColor: '#c4b5fd',
    emoji: '📖',
    pages: [
      'All things whatsoever ye would that men should do to you, do ye even so to them.',
      'Trust in the LORD with all thine heart; and lean not unto thine own understanding.',
      'The fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith,',
      'Meekness, temperance: against such there is no law. Be kind and stay true!'
    ]
  }
];
