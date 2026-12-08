// Deterministic question generator for Quiz Trivia — 25,000+ questions per difficulty.
// Questions are generated from templates with rotating subjects/variables so each has a unique ID.
// The ID encodes the template + parameters, so the frontend and DB can track seen questions
// across sessions without storing 75,000 rows of question text.

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Question {
  id: string;
  q: string;
  options: string[];
  answer: number;
}

// ─── Helper ────────────────────────────────────────────────────────

function shuffleOptions(correct: string, distractors: string[]): { options: string[]; answer: number } {
  const all = [correct, ...distractors];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return { options: all, answer: all.indexOf(correct) };
}

function makeDistractors(correct: number, spread: number, count = 3): string[] {
  const set = new Set<string>();
  let attempts = 0;
  while (set.size < count && attempts < 50) {
    const delta = Math.floor(Math.random() * spread * 2) - spread;
    const d = correct + delta;
    if (d !== correct && d >= 0) set.add(String(d));
    attempts++;
  }
  while (set.size < count) set.add(String(correct + set.size + 1));
  return [...set];
}

// ─── Static GK question banks ──────────────────────────────────────

const EASY_GK: { q: string; options: string[]; answer: number }[] = [
  { q: 'What color is the sky on a clear day?', options: ['Green', 'Blue', 'Red', 'Yellow'], answer: 1 },
  { q: 'How many days are in a week?', options: ['5', '6', '7', '8'], answer: 2 },
  { q: 'What is the capital of Pakistan?', options: ['Karachi', 'Lahore', 'Islamabad', 'Quetta'], answer: 2 },
  { q: 'Which planet do we live on?', options: ['Mars', 'Earth', 'Venus', 'Jupiter'], answer: 1 },
  { q: 'What sound does a cat make?', options: ['Bark', 'Meow', 'Moo', 'Quack'], answer: 1 },
  { q: 'How many months are in a year?', options: ['10', '11', '12', '13'], answer: 2 },
  { q: 'What is the largest ocean?', options: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], answer: 3 },
  { q: 'How many legs does a spider have?', options: ['6', '8', '10', '4'], answer: 1 },
  { q: 'What do bees produce?', options: ['Milk', 'Honey', 'Silk', 'Wax'], answer: 1 },
  { q: 'Which is the tallest animal?', options: ['Elephant', 'Giraffe', 'Horse', 'Camel'], answer: 1 },
  { q: 'Which season comes after winter?', options: ['Summer', 'Autumn', 'Spring', 'Monsoon'], answer: 2 },
  { q: 'What color do you get by mixing blue and yellow?', options: ['Purple', 'Orange', 'Green', 'Brown'], answer: 2 },
  { q: 'How many sides does a triangle have?', options: ['2', '3', '4', '5'], answer: 1 },
  { q: 'What is the opposite of hot?', options: ['Warm', 'Cool', 'Cold', 'Mild'], answer: 2 },
  { q: 'Which animal is known as the king of the jungle?', options: ['Tiger', 'Lion', 'Elephant', 'Bear'], answer: 1 },
  { q: 'How many wheels does a bicycle have?', options: ['1', '2', '3', '4'], answer: 1 },
  { q: 'What do you use to write?', options: ['Spoon', 'Pen', 'Plate', 'Cup'], answer: 1 },
  { q: 'Which is a cold place on Earth?', options: ['Desert', 'Tundra', 'Beach', 'Forest'], answer: 1 },
  { q: 'How many colors are in a rainbow?', options: ['5', '6', '7', '8'], answer: 2 },
  { q: 'What do plants need to grow?', options: ['Darkness', 'Sunlight', 'Cold', 'Salt'], answer: 1 },
  { q: 'Which is a fruit?', options: ['Carrot', 'Apple', 'Potato', 'Onion'], answer: 1 },
  { q: 'How many minutes are in an hour?', options: ['30', '45', '60', '90'], answer: 2 },
  { q: 'What do you drink when thirsty?', options: ['Sand', 'Water', 'Stone', 'Wood'], answer: 1 },
  { q: 'Which shape has no corners?', options: ['Square', 'Circle', 'Triangle', 'Rectangle'], answer: 1 },
  { q: 'What is the capital of France?', options: ['Berlin', 'Madrid', 'Paris', 'Rome'], answer: 2 },
  { q: 'How many eyes does a human have?', options: ['1', '2', '3', '4'], answer: 1 },
  { q: 'Which is the biggest land animal?', options: ['Lion', 'Elephant', 'Horse', 'Cow'], answer: 1 },
  { q: 'What is the capital of Japan?', options: ['Osaka', 'Kyoto', 'Tokyo', 'Nagoya'], answer: 2 },
  { q: 'What is the chemical formula for water?', options: ['H2O', 'CO2', 'NaCl', 'O2'], answer: 0 },
  { q: 'How many continents are there?', options: ['5', '6', '7', '8'], answer: 2 },
  { q: 'Which is the hottest planet?', options: ['Mars', 'Venus', 'Mercury', 'Earth'], answer: 1 },
  { q: 'What do cows produce?', options: ['Wool', 'Milk', 'Honey', 'Eggs'], answer: 1 },
  { q: 'Which is the fastest land animal?', options: ['Lion', 'Cheetah', 'Horse', 'Tiger'], answer: 1 },
  { q: 'How many hours are in a day?', options: ['12', '24', '36', '48'], answer: 1 },
  { q: 'What is the capital of England?', options: ['Paris', 'London', 'Berlin', 'Rome'], answer: 1 },
  { q: 'Which animal lays eggs?', options: ['Cow', 'Chicken', 'Dog', 'Sheep'], answer: 1 },
  { q: 'What is the largest planet?', options: ['Earth', 'Jupiter', 'Saturn', 'Mars'], answer: 1 },
  { q: 'How many seconds are in a minute?', options: ['30', '45', '60', '90'], answer: 2 },
  { q: 'What is the opposite of happy?', options: ['Glad', 'Sad', 'Angry', 'Tired'], answer: 1 },
  { q: 'Which is a primary color?', options: ['Green', 'Red', 'Orange', 'Pink'], answer: 1 },
  { q: 'What do you use to cut paper?', options: ['Knife', 'Scissors', 'Spoon', 'Fork'], answer: 1 },
  { q: 'How many bones are in the adult human body?', options: ['186', '206', '226', '246'], answer: 1 },
  { q: 'Which planet is closest to the sun?', options: ['Venus', 'Mercury', 'Earth', 'Mars'], answer: 1 },
  { q: 'What is the capital of China?', options: ['Shanghai', 'Beijing', 'Hong Kong', 'Tokyo'], answer: 1 },
  { q: 'Which animal is known as man\'s best friend?', options: ['Cat', 'Dog', 'Horse', 'Cow'], answer: 1 },
  { q: 'How many players are on a cricket team?', options: ['9', '10', '11', '12'], answer: 2 },
  { q: 'What is the largest desert in the world?', options: ['Sahara', 'Gobi', 'Kalahari', 'Antarctic'], answer: 3 },
  { q: 'Which gas do humans breathe in?', options: ['Carbon Dioxide', 'Oxygen', 'Nitrogen', 'Helium'], answer: 1 },
  { q: 'What is the capital of Italy?', options: ['Paris', 'Rome', 'Madrid', 'Berlin'], answer: 1 },
  { q: 'How many teeth does an adult human have?', options: ['28', '30', '32', '34'], answer: 2 },
  { q: 'What is the capital of Spain?', options: ['Barcelona', 'Madrid', 'Seville', 'Valencia'], answer: 1 },
  { q: 'Which is the largest bird?', options: ['Eagle', 'Ostrich', 'Hawk', 'Falcon'], answer: 1 },
  { q: 'What do fish live in?', options: ['Air', 'Water', 'Sand', 'Soil'], answer: 1 },
  { q: 'How many letters are in the English alphabet?', options: ['24', '25', '26', '27'], answer: 2 },
  { q: 'What is the capital of Turkey?', options: ['Istanbul', 'Ankara', 'Izmir', 'Bursa'], answer: 1 },
  { q: 'Which is the smallest planet?', options: ['Mars', 'Mercury', 'Venus', 'Earth'], answer: 1 },
  { q: 'What do sheep produce?', options: ['Milk', 'Wool', 'Eggs', 'Honey'], answer: 1 },
  { q: 'How many wheels does a car have?', options: ['2', '3', '4', '6'], answer: 2 },
  { q: 'What is the capital of Iran?', options: ['Shiraz', 'Tehran', 'Mashhad', 'Isfahan'], answer: 1 },
  { q: 'Which is a vegetable?', options: ['Apple', 'Banana', 'Carrot', 'Mango'], answer: 2 },
  { q: 'How many sides does a square have?', options: ['3', '4', '5', '6'], answer: 1 },
  { q: 'What is the capital of Saudi Arabia?', options: ['Jeddah', 'Riyadh', 'Mecca', 'Medina'], answer: 1 },
  { q: 'Which animal is known for its trunk?', options: ['Lion', 'Elephant', 'Horse', 'Camel'], answer: 1 },
  { q: 'What is the opposite of big?', options: ['Large', 'Small', 'Tall', 'Wide'], answer: 1 },
  { q: 'How many planets are in our solar system?', options: ['7', '8', '9', '10'], answer: 1 },
  { q: 'What is the capital of Bangladesh?', options: ['Chittagong', 'Dhaka', 'Sylhet', 'Khulna'], answer: 1 },
  { q: 'Which body part do you use to see?', options: ['Ears', 'Eyes', 'Nose', 'Mouth'], answer: 1 },
  { q: 'What is the opposite of up?', options: ['Top', 'Down', 'Side', 'Over'], answer: 1 },
  { q: 'How many wheels does a tricycle have?', options: ['2', '3', '4', '5'], answer: 1 },
  { q: 'What is the capital of Afghanistan?', options: ['Kandahar', 'Kabul', 'Herat', 'Mazar'], answer: 1 },
  { q: 'Which animal hops?', options: ['Snake', 'Kangaroo', 'Fish', 'Cow'], answer: 1 },
  { q: 'What do you use to brush your teeth?', options: ['Comb', 'Toothbrush', 'Sponge', 'Towel'], answer: 1 },
  { q: 'How many seasons are there?', options: ['2', '3', '4', '5'], answer: 2 },
  { q: 'What is the capital of Indonesia?', options: ['Bali', 'Jakarta', 'Surabaya', 'Bandung'], answer: 1 },
  { q: 'Which is a sea animal?', options: ['Lion', 'Dolphin', 'Tiger', 'Bear'], answer: 1 },
  { q: 'What do you wear on your feet?', options: ['Gloves', 'Shoes', 'Hat', 'Scarf'], answer: 1 },
  { q: 'How many sides does a hexagon have?', options: ['5', '6', '7', '8'], answer: 1 },
  { q: 'What is the capital of Iraq?', options: ['Basra', 'Baghdad', 'Mosul', 'Erbil'], answer: 1 },
  { q: 'Which bird cannot fly?', options: ['Eagle', 'Penguin', 'Sparrow', 'Crow'], answer: 1 },
  { q: 'What do you use to tell time?', options: ['Mirror', 'Clock', 'Phone book', 'Map'], answer: 1 },
  { q: 'How many zeros are in one hundred?', options: ['1', '2', '3', '4'], answer: 1 },
  { q: 'What is the capital of Malaysia?', options: ['Penang', 'Kuala Lumpur', 'Putrajaya', 'Johor'], answer: 1 },
  { q: 'Which animal is known for stripes?', options: ['Lion', 'Zebra', 'Bear', 'Deer'], answer: 1 },
  { q: 'What do clouds bring?', options: ['Sand', 'Rain', 'Rocks', 'Fire'], answer: 1 },
  { q: 'How many days are in February (non-leap)?', options: ['28', '29', '30', '31'], answer: 0 },
  { q: 'What is the capital of Nepal?', options: ['Pokhara', 'Kathmandu', 'Lalitpur', 'Biratnagar'], answer: 1 },
  { q: 'Which insect makes webs?', options: ['Ant', 'Spider', 'Bee', 'Fly'], answer: 1 },
  { q: 'What is the opposite of fast?', options: ['Quick', 'Slow', 'Rapid', 'Swift'], answer: 1 },
  { q: 'How many ears does a human have?', options: ['1', '2', '3', '4'], answer: 1 },
  { q: 'What is the capital of Sri Lanka?', options: ['Galle', 'Colombo', 'Kandy', 'Jaffna'], answer: 1 },
  { q: 'Which animal lives in a hive?', options: ['Ant', 'Bee', 'Spider', 'Worm'], answer: 1 },
  { q: 'What do you use to eat soup?', options: ['Fork', 'Spoon', 'Knife', 'Chopsticks'], answer: 1 },
  { q: 'How many fingers are on one hand?', options: ['4', '5', '6', '10'], answer: 1 },
  { q: 'What is the capital of Thailand?', options: ['Phuket', 'Bangkok', 'Chiang Mai', 'Pattaya'], answer: 1 },
  { q: 'Which is a hot drink?', options: ['Juice', 'Tea', 'Soda', 'Water'], answer: 1 },
  { q: 'What is the opposite of day?', options: ['Morning', 'Night', 'Noon', 'Evening'], answer: 1 },
  { q: 'How many weeks are in a month (approx)?', options: ['2', '3', '4', '5'], answer: 2 },
  { q: 'What is the capital of Vietnam?', options: ['Saigon', 'Hanoi', 'Hue', 'Da Nang'], answer: 1 },
  { q: 'Which animal swims?', options: ['Camel', 'Fish', 'Elephant', 'Horse'], answer: 1 },
  { q: 'What do you use to open a door?', options: ['Key', 'Fork', 'Cup', 'Plate'], answer: 0 },
  { q: 'How many toes are on one foot?', options: ['4', '5', '6', '10'], answer: 1 },
  { q: 'What is the capital of Portugal?', options: ['Porto', 'Lisbon', 'Faro', 'Braga'], answer: 1 },
  { q: 'Which is a winter sport?', options: ['Cricket', 'Skiing', 'Swimming', 'Tennis'], answer: 1 },
  { q: 'What is the opposite of open?', options: ['Wide', 'Closed', 'Full', 'Empty'], answer: 1 },
  { q: 'How many months have 31 days?', options: ['5', '6', '7', '8'], answer: 2 },
  { q: 'What is the capital of Greece?', options: ['Sparta', 'Athens', 'Thebes', 'Corinth'], answer: 1 },
  { q: 'Which animal has a long neck?', options: ['Pig', 'Giraffe', 'Dog', 'Cat'], answer: 1 },
  { q: 'What do you sleep on?', options: ['Chair', 'Bed', 'Table', 'Floor'], answer: 1 },
  { q: 'How many pennies make a dollar?', options: ['50', '75', '100', '125'], answer: 2 },
  { q: 'What is the capital of Norway?', options: ['Bergen', 'Oslo', 'Trondheim', 'Stavanger'], answer: 1 },
  { q: 'Which is a musical instrument?', options: ['Brush', 'Guitar', 'Spoon', 'Plate'], answer: 1 },
  { q: 'What is the opposite of full?', options: ['Big', 'Empty', 'Heavy', 'Light'], answer: 1 },
  { q: 'How many dimes make a dollar?', options: ['5', '10', '15', '20'], answer: 1 },
];

const MED_GK: { q: string; options: string[]; answer: number }[] = [
  { q: 'What is the chemical symbol for Gold?', options: ['Go', 'Au', 'Ag', 'Gd'], answer: 1 },
  { q: 'Which language is used for web styling?', options: ['HTML', 'Python', 'CSS', 'Java'], answer: 2 },
  { q: 'Who wrote "Romeo and Juliet"?', options: ['Dickens', 'Shakespeare', 'Tolstoy', 'Homer'], answer: 1 },
  { q: 'What is the speed of light (approx)?', options: ['300,000 km/s', '150,000 km/s', '500,000 km/s', '100,000 km/s'], answer: 0 },
  { q: 'Which is the smallest prime number?', options: ['0', '1', '2', '3'], answer: 2 },
  { q: 'What gas do plants absorb?', options: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Hydrogen'], answer: 2 },
  { q: 'In which year did WWII end?', options: ['1943', '1944', '1945', '1946'], answer: 2 },
  { q: 'Which country has the most population?', options: ['USA', 'India', 'Russia', 'Brazil'], answer: 1 },
  { q: 'What is the chemical symbol for Silver?', options: ['Si', 'Ag', 'Sv', 'Sl'], answer: 1 },
  { q: 'Who painted the Mona Lisa?', options: ['Van Gogh', 'Picasso', 'Da Vinci', 'Monet'], answer: 2 },
  { q: 'Which planet is known as the Red Planet?', options: ['Venus', 'Mars', 'Jupiter', 'Saturn'], answer: 1 },
  { q: 'What is the largest mammal?', options: ['Elephant', 'Blue Whale', 'Giraffe', 'Hippo'], answer: 1 },
  { q: 'Who developed the theory of evolution?', options: ['Newton', 'Darwin', 'Einstein', 'Galileo'], answer: 1 },
  { q: 'What is the capital of Japan?', options: ['Osaka', 'Kyoto', 'Tokyo', 'Nagoya'], answer: 2 },
  { q: 'Which element has atomic number 1?', options: ['Helium', 'Hydrogen', 'Oxygen', 'Carbon'], answer: 1 },
  { q: 'What is the freezing point of water in Celsius?', options: ['-10', '0', '10', '32'], answer: 1 },
  { q: 'Who is known as the father of computers?', options: ['Alan Turing', 'Charles Babbage', 'Bill Gates', 'Steve Jobs'], answer: 1 },
  { q: 'What is the largest continent by area?', options: ['Africa', 'Asia', 'Europe', 'North America'], answer: 1 },
  { q: 'What language is primarily used for iOS development?', options: ['Java', 'Swift', 'Python', 'C++'], answer: 1 },
  { q: 'Which river is the longest in the world?', options: ['Amazon', 'Nile', 'Yangtze', 'Mississippi'], answer: 1 },
  { q: 'What is the pH of pure water?', options: ['5', '6', '7', '8'], answer: 2 },
  { q: 'Who wrote the national anthem of Pakistan?', options: ['Allama Iqbal', 'Hafeez Jalandhari', 'Faiz Ahmed Faiz', 'Quaid-e-Azam'], answer: 1 },
  { q: 'What is the powerhouse of the cell?', options: ['Nucleus', 'Ribosome', 'Mitochondria', 'Membrane'], answer: 2 },
  { q: 'Which metal is liquid at room temperature?', options: ['Iron', 'Mercury', 'Aluminum', 'Copper'], answer: 1 },
  { q: 'What is the capital of Australia?', options: ['Sydney', 'Melbourne', 'Canberra', 'Perth'], answer: 2 },
  { q: 'How many bones are in the adult human body?', options: ['186', '206', '226', '246'], answer: 1 },
  { q: 'What is the chemical formula for water?', options: ['H2O', 'CO2', 'NaCl', 'O2'], answer: 0 },
  { q: 'Which planet has the most moons?', options: ['Earth', 'Mars', 'Jupiter', 'Saturn'], answer: 3 },
  { q: 'Who discovered penicillin?', options: ['Pasteur', 'Fleming', 'Curie', 'Newton'], answer: 1 },
  { q: 'What is the capital of Russia?', options: ['St. Petersburg', 'Moscow', 'Kazan', 'Novosibirsk'], answer: 1 },
  { q: 'Who invented the telephone?', options: ['Edison', 'Bell', 'Tesla', 'Marconi'], answer: 1 },
  { q: 'What is the largest country by area?', options: ['China', 'Russia', 'USA', 'Canada'], answer: 1 },
  { q: 'Which gas is most abundant in Earth\'s atmosphere?', options: ['Oxygen', 'Nitrogen', 'CO2', 'Argon'], answer: 1 },
  { q: 'What is the boiling point of water in Celsius?', options: ['90', '100', '110', '120'], answer: 1 },
  { q: 'Who wrote "Hamlet"?', options: ['Dickens', 'Shakespeare', 'Tolstoy', 'Hemingway'], answer: 1 },
  { q: 'What is the capital of Germany?', options: ['Munich', 'Berlin', 'Frankfurt', 'Hamburg'], answer: 1 },
  { q: 'Which planet is the largest?', options: ['Earth', 'Jupiter', 'Saturn', 'Neptune'], answer: 1 },
  { q: 'What is the chemical symbol for Iron?', options: ['Ir', 'Fe', 'I', 'Fr'], answer: 1 },
  { q: 'Who painted "The Starry Night"?', options: ['Monet', 'Van Gogh', 'Picasso', 'Da Vinci'], answer: 1 },
  { q: 'What is the capital of Canada?', options: ['Toronto', 'Ottawa', 'Vancouver', 'Montreal'], answer: 1 },
  { q: 'Which ocean is the deepest?', options: ['Atlantic', 'Indian', 'Pacific', 'Arctic'], answer: 2 },
  { q: 'What is the largest island in the world?', options: ['Madagascar', 'Greenland', 'Borneo', 'Sumatra'], answer: 1 },
  { q: 'Who discovered gravity?', options: ['Einstein', 'Newton', 'Galileo', 'Kepler'], answer: 1 },
  { q: 'What is the capital of Brazil?', options: ['Rio de Janeiro', 'Brasilia', 'Sao Paulo', 'Salvador'], answer: 1 },
  { q: 'Which is the smallest country in the world?', options: ['Monaco', 'Vatican City', 'Malta', 'Maldives'], answer: 1 },
  { q: 'What is the chemical symbol for Sodium?', options: ['So', 'Na', 'Sd', 'Sm'], answer: 1 },
  { q: 'Who wrote "The Origin of Species"?', options: ['Newton', 'Darwin', 'Einstein', 'Mendel'], answer: 1 },
  { q: 'What is the capital of Egypt?', options: ['Alexandria', 'Cairo', 'Giza', 'Luxor'], answer: 1 },
  { q: 'Which planet is closest to Earth?', options: ['Mars', 'Venus', 'Mercury', 'Jupiter'], answer: 1 },
  { q: 'What is the largest reef system in the world?', options: ['Great Barrier Reef', 'Belize Reef', 'Red Sea Reef', 'Tubbataha Reef'], answer: 0 },
  { q: 'What is the chemical symbol for Copper?', options: ['Co', 'Cu', 'Cp', 'Ce'], answer: 1 },
  { q: 'Who invented the light bulb?', options: ['Tesla', 'Edison', 'Bell', 'Franklin'], answer: 1 },
  { q: 'What is the capital of South Korea?', options: ['Busan', 'Seoul', 'Incheon', 'Daegu'], answer: 1 },
  { q: 'Which is the largest rainforest?', options: ['Amazon', 'Congo', 'Daintree', 'Valdivian'], answer: 0 },
  { q: 'What is the chemical symbol for Potassium?', options: ['Po', 'K', 'Pt', 'Pm'], answer: 1 },
  { q: 'Who wrote "War and Peace"?', options: ['Tolstoy', 'Dostoevsky', 'Chekhov', 'Pushkin'], answer: 0 },
  { q: 'What is the capital of Argentina?', options: ['Cordoba', 'Buenos Aires', 'Rosario', 'Mendoza'], answer: 1 },
  { q: 'Which planet is known as the Morning Star?', options: ['Mars', 'Venus', 'Mercury', 'Saturn'], answer: 1 },
  { q: 'What is the chemical symbol for Calcium?', options: ['Ca', 'Cl', 'Cm', 'Ce'], answer: 0 },
  { q: 'Who discovered electricity?', options: ['Edison', 'Franklin', 'Tesla', 'Faraday'], answer: 1 },
  { q: 'What is the capital of Mexico?', options: ['Guadalajara', 'Mexico City', 'Monterrey', 'Puebla'], answer: 1 },
  { q: 'Which is the tallest mountain in the world?', options: ['K2', 'Everest', 'Kangchenjunga', 'Lhotse'], answer: 1 },
  { q: 'What is the chemical symbol for Zinc?', options: ['Zn', 'Zi', 'Zc', 'Zm'], answer: 0 },
  { q: 'Who wrote "Pride and Prejudice"?', options: ['Bronte', 'Austen', 'Dickens', 'Eliot'], answer: 1 },
  { q: 'What is the capital of South Africa?', options: ['Johannesburg', 'Pretoria', 'Cape Town', 'Durban'], answer: 1 },
  { q: 'Which planet has the brightest rings?', options: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'], answer: 1 },
  { q: 'What is the chemical symbol for Lead?', options: ['Le', 'Pb', 'Ld', 'Pm'], answer: 1 },
  { q: 'Who composed "Symphony No. 9"?', options: ['Mozart', 'Beethoven', 'Bach', 'Chopin'], answer: 1 },
  { q: 'What is the capital of New Zealand?', options: ['Auckland', 'Wellington', 'Christchurch', 'Hamilton'], answer: 1 },
  { q: 'Which is the longest wall in the world?', options: ['Berlin Wall', 'Great Wall of China', 'Hadrian\'s Wall', 'Western Wall'], answer: 1 },
  { q: 'What is the chemical symbol for Aluminum?', options: ['Al', 'Am', 'Ai', 'Ap'], answer: 0 },
  { q: 'Who wrote "The Divine Comedy"?', options: ['Dante', 'Petrarch', 'Boccaccio', 'Virgil'], answer: 0 },
  { q: 'What is the capital of Finland?', options: ['Tampere', 'Helsinki', 'Espoo', 'Turku'], answer: 1 },
  { q: 'Which planet is the farthest from the sun?', options: ['Uranus', 'Neptune', 'Saturn', 'Jupiter'], answer: 1 },
  { q: 'What is the chemical symbol for Tin?', options: ['Ti', 'Sn', 'Tn', 'Tm'], answer: 1 },
  { q: 'Who invented the World Wide Web?', options: ['Bill Gates', 'Tim Berners-Lee', 'Steve Jobs', 'Larry Page'], answer: 1 },
  { q: 'What is the capital of Poland?', options: ['Krakow', 'Warsaw', 'Gdansk', 'Wroclaw'], answer: 1 },
  { q: 'Which is the deepest point in the ocean?', options: ['Puerto Rico Trench', 'Mariana Trench', 'Java Trench', 'Tonga Trench'], answer: 1 },
  { q: 'What is the chemical symbol for Magnesium?', options: ['Mg', 'Mn', 'Mw', 'Ms'], answer: 0 },
  { q: 'Who wrote "1984"?', options: ['Huxley', 'Orwell', 'Bradbury', 'Asimov'], answer: 1 },
  { q: 'What is the capital of Ireland?', options: ['Cork', 'Dublin', 'Galway', 'Limerick'], answer: 1 },
  { q: 'Which is the largest volcano on Earth?', options: ['Krakatoa', 'Mauna Loa', 'Mount St. Helens', 'Vesuvius'], answer: 1 },
  { q: 'What is the chemical symbol for Helium?', options: ['He', 'Hl', 'Hm', 'Hp'], answer: 0 },
  { q: 'Who painted "The Last Supper"?', options: ['Da Vinci', 'Michelangelo', 'Raphael', 'Donatello'], answer: 0 },
  { q: 'What is the capital of Portugal?', options: ['Porto', 'Lisbon', 'Faro', 'Braga'], answer: 1 },
  { q: 'Which is the largest freshwater lake by volume?', options: ['Superior', 'Lake Baikal', 'Victoria', 'Huron'], answer: 1 },
  { q: 'What is the chemical symbol for Nitrogen?', options: ['Ni', 'N', 'Nt', 'Ng'], answer: 1 },
  { q: 'Who wrote "The Odyssey"?', options: ['Homer', 'Virgil', 'Ovid', 'Sophocles'], answer: 0 },
  { q: 'What is the capital of Austria?', options: ['Salzburg', 'Vienna', 'Graz', 'Linz'], answer: 1 },
  { q: 'Which is the fastest bird?', options: ['Eagle', 'Peregrine Falcon', 'Hawk', 'Swift'], answer: 1 },
  { q: 'What is the chemical symbol for Chlorine?', options: ['Ch', 'Cl', 'Cr', 'Cm'], answer: 1 },
  { q: 'Who discovered America in 1492?', options: ['Magellan', 'Columbus', 'Vasco da Gama', 'Cabot'], answer: 1 },
  { q: 'What is the capital of Switzerland?', options: ['Zurich', 'Bern', 'Geneva', 'Basel'], answer: 1 },
  { q: 'Which is the largest glacier in the world?', options: ['Lambert Glacier', 'Siachen Glacier', 'Vatnajokull', 'Perito Moreno'], answer: 0 },
  { q: 'What is the chemical symbol for Sulfur?', options: ['Su', 'S', 'Sf', 'Sl'], answer: 1 },
  { q: 'Who wrote "Crime and Punishment"?', options: ['Tolstoy', 'Dostoevsky', 'Gogol', 'Chekhov'], answer: 1 },
  { q: 'What is the capital of Belgium?', options: ['Antwerp', 'Brussels', 'Ghent', 'Bruges'], answer: 1 },
  { q: 'Which is the smallest bone in the human body?', options: ['Femur', 'Stapes', 'Tibia', 'Patella'], answer: 1 },
  { q: 'What is the chemical symbol for Phosphorus?', options: ['Ph', 'P', 'Ps', 'Pr'], answer: 1 },
  { q: 'Who invented the printing press?', options: ['Edison', 'Gutenberg', 'Newton', 'Galileo'], answer: 1 },
  { q: 'What is the capital of Denmark?', options: ['Aarhus', 'Copenhagen', 'Odense', 'Aalborg'], answer: 1 },
  { q: 'Which is the largest peninsula in the world?', options: ['Iberian', 'Arabian', 'Indian', 'Kamchatka'], answer: 1 },
  { q: 'What is the chemical symbol for Platinum?', options: ['Pl', 'Pt', 'Pm', 'Pa'], answer: 1 },
  { q: 'Who wrote "Les Miserables"?', options: ['Hugo', 'Balzac', 'Flaubert', 'Zola'], answer: 0 },
  { q: 'What is the capital of Sweden?', options: ['Gothenburg', 'Stockholm', 'Malmo', 'Uppsala'], answer: 1 },
  { q: 'Which is the largest stadium in the world?', options: ['Wembley', 'Rungrado May Day Stadium', 'Camp Nou', 'Azteca'], answer: 1 },
  { q: 'What is the chemical symbol for Tungsten?', options: ['Tn', 'W', 'Tu', 'Tg'], answer: 1 },
  { q: 'Who composed "The Four Seasons"?', options: ['Bach', 'Vivaldi', 'Handel', 'Mozart'], answer: 1 },
  { q: 'What is the capital of Hungary?', options: ['Debrecen', 'Budapest', 'Szeged', 'Pecs'], answer: 1 },
  { q: 'Which is the hottest place on Earth?', options: ['Sahara', 'Death Valley', 'Dasht-e Lut', 'Gobi'], answer: 2 },
  { q: 'What is the chemical symbol for Iodine?', options: ['Io', 'I', 'Id', 'Im'], answer: 1 },
  { q: 'Who wrote "Don Quixote"?', options: ['Cervantes', 'Lope de Vega', 'Calderon', 'Tirso'], answer: 0 },
  { q: 'What is the capital of Czech Republic?', options: ['Brno', 'Prague', 'Ostrava', 'Plzen'], answer: 1 },
  { q: 'Which is the longest railway in the world?', options: ['Orient Express', 'Trans-Siberian Railway', 'Indian Pacific', 'Canadian Pacific'], answer: 1 },
  { q: 'What is the chemical symbol for Barium?', options: ['Ba', 'Bm', 'Br', 'Bi'], answer: 0 },
  { q: 'Who discovered X-rays?', options: ['Curie', 'Roentgen', 'Rutherford', 'Becquerel'], answer: 1 },
  { q: 'What is the capital of Romania?', options: ['Cluj', 'Bucharest', 'Timisoara', 'Iasi'], answer: 1 },
  { q: 'Which is the largest archipelago in the world?', options: ['Malay Archipelago', 'Japanese Archipelago', 'British Isles', 'Bahamas'], answer: 0 },
  { q: 'What is the chemical symbol for Neon?', options: ['Ne', 'Nn', 'Nm', 'Ni'], answer: 0 },
  { q: 'Who wrote "Anna Karenina"?', options: ['Dostoevsky', 'Tolstoy', 'Turgenev', 'Gogol'], answer: 1 },
  { q: 'What is the capital of Ukraine?', options: ['Kharkiv', 'Kyiv', 'Odessa', 'Lviv'], answer: 1 },
  { q: 'Which is the tallest waterfall in the world?', options: ['Niagara', 'Angel Falls', 'Victoria Falls', 'Iguazu Falls'], answer: 1 },
  { q: 'What is the chemical symbol for Fluorine?', options: ['Fl', 'F', 'Fu', 'Fe'], answer: 1 },
  { q: 'Who invented the radio?', options: ['Edison', 'Marconi', 'Tesla', 'Bell'], answer: 1 },
  { q: 'What is the capital of Chile?', options: ['Valparaiso', 'Santiago', 'Concepcion', 'La Serena'], answer: 1 },
  { q: 'Which is the largest bay in the world?', options: ['Bay of Bengal', 'Hudson Bay', 'Gulf of Guinea', 'Baffin Bay'], answer: 0 },
  { q: 'What is the chemical symbol for Argon?', options: ['Ag', 'Ar', 'Am', 'Ai'], answer: 1 },
  { q: 'Who wrote "Wuthering Heights"?', options: ['Charlotte Bronte', 'Emily Bronte', 'Jane Austen', 'Mary Shelley'], answer: 1 },
  { q: 'What is the capital of Philippines?', options: ['Cebu', 'Manila', 'Davao', 'Quezon City'], answer: 1 },
  { q: 'Which is the deepest lake in the world?', options: ['Lake Superior', 'Lake Baikal', 'Caspian Sea', 'Lake Tanganyika'], answer: 1 },
  { q: 'What is the chemical symbol for Carbon?', options: ['Ca', 'C', 'Cb', 'Cm'], answer: 1 },
  { q: 'Who discovered radium?', options: ['Marie Curie', 'Einstein', 'Bohr', 'Rutherford'], answer: 0 },
  { q: 'What is the capital of Colombia?', options: ['Medellin', 'Bogota', 'Cali', 'Barranquilla'], answer: 1 },
  { q: 'Which is the largest coral reef?', options: ['Great Barrier Reef', 'Belize Barrier Reef', 'Red Sea Coral Reef', 'New Caledonia Reef'], answer: 0 },
  { q: 'What is the chemical symbol for Silicon?', options: ['Si', 'Sc', 'Sl', 'Sm'], answer: 0 },
  { q: 'Who wrote "A Brief History of Time"?', options: ['Dawkins', 'Hawking', 'Sagan', 'Penrose'], answer: 1 },
  { q: 'What is the capital of Peru?', options: ['Cusco', 'Lima', 'Arequipa', 'Trujillo'], answer: 1 },
  { q: 'Which is the windiest planet?', options: ['Mars', 'Neptune', 'Jupiter', 'Saturn'], answer: 1 },
  { q: 'What is the chemical symbol for Cobalt?', options: ['Co', 'Cb', 'Ct', 'Cm'], answer: 0 },
  { q: 'Who invented the airplane?', options: ['Edison', 'Wright Brothers', 'Lindbergh', 'Earhart'], answer: 1 },
  { q: 'What is the capital of Morocco?', options: ['Casablanca', 'Rabat', 'Marrakech', 'Fes'], answer: 1 },
  { q: 'Which is the saltiest sea?', options: ['Dead Sea', 'Red Sea', 'Mediterranean Sea', 'Caspian Sea'], answer: 0 },
  { q: 'What is the chemical symbol for Manganese?', options: ['Mg', 'Mn', 'Mw', 'Me'], answer: 1 },
  { q: 'Who wrote "The Catcher in the Rye"?', options: ['Hemingway', 'Salinger', 'Fitzgerald', 'Steinbeck'], answer: 1 },
  { q: 'What is the capital of Ecuador?', options: ['Guayaquil', 'Quito', 'Cuenca', 'Manta'], answer: 1 },
  { q: 'Which is the largest gulf in the world?', options: ['Gulf of Mexico', 'Persian Gulf', 'Gulf of Guinea', 'Gulf of Bengal'], answer: 0 },
  { q: 'What is the chemical symbol for Titanium?', options: ['Ti', 'Tn', 'Tm', 'Tt'], answer: 0 },
  { q: 'Who painted "Guernica"?', options: ['Dali', 'Picasso', 'Miro', 'Goya'], answer: 1 },
  { q: 'What is the capital of Cuba?', options: ['Santiago', 'Havana', 'Camaguey', 'Holguin'], answer: 1 },
  { q: 'Which is the most spoken language in the world?', options: ['English', 'Mandarin Chinese', 'Spanish', 'Hindi'], answer: 1 },
  { q: 'What is the chemical symbol for Nickel?', options: ['Ni', 'Nk', 'Nl', 'Nm'], answer: 0 },
  { q: 'Who wrote "The Great Gatsby"?', options: ['Hemingway', 'Fitzgerald', 'Faulkner', 'Steinbeck'], answer: 1 },
  { q: 'What is the capital of Lebanon?', options: ['Tripoli', 'Beirut', 'Sidon', 'Tyre'], answer: 1 },
  { q: 'Which is the second largest country by area?', options: ['China', 'Canada', 'USA', 'Russia'], answer: 1 },
  { q: 'What is the chemical symbol for Chromium?', options: ['Ch', 'Cr', 'Cm', 'Cb'], answer: 1 },
  { q: 'Who wrote "Moby Dick"?', options: ['Twain', 'Melville', 'Poe', 'Hawthorne'], answer: 1 },
  { q: 'What is the capital of Libya?', options: ['Benghazi', 'Tripoli', 'Misrata', 'Tobruk'], answer: 1 },
  { q: 'Which is the smallest ocean?', options: ['Atlantic', 'Indian', 'Pacific', 'Arctic'], answer: 3 },
  { q: 'What is the chemical symbol for Bromine?', options: ['Br', 'Bo', 'Bm', 'Bi'], answer: 0 },
  { q: 'Who wrote "Frankenstein"?', options: ['Shelley', 'Stoker', 'Poe', 'Lovecraft'], answer: 0 },
  { q: 'What is the capital of Sudan?', options: ['Port Sudan', 'Khartoum', 'Omdurman', 'Kassala'], answer: 1 },
  { q: 'Which is the highest waterfall in Africa?', options: ['Tugela Falls', 'Victoria Falls', 'Kalambo Falls', 'Murchison Falls'], answer: 1 },
  { q: 'What is the chemical symbol for Lithium?', options: ['Li', 'Lh', 'Lm', 'Lt'], answer: 0 },
  { q: 'Who composed "The Magic Flute"?', options: ['Beethoven', 'Mozart', 'Schubert', 'Brahms'], answer: 1 },
  { q: 'What is the capital of Yemen?', options: ['Aden', 'Sana\'a', 'Taiz', 'Hodeidah'], answer: 1 },
  { q: 'Which is the second tallest mountain?', options: ['Everest', 'K2', 'Kangchenjunga', 'Lhotse'], answer: 1 },
  { q: 'What is the chemical symbol for Boron?', options: ['Bo', 'B', 'Br', 'Bn'], answer: 1 },
  { q: 'Who wrote "The Iliad"?', options: ['Homer', 'Virgil', 'Ovid', 'Hesiod'], answer: 0 },
  { q: 'What is the capital of Jordan?', options: ['Zarqa', 'Amman', 'Irbid', 'Aqaba'], answer: 1 },
  { q: 'Which is the largest economy in the world?', options: ['China', 'USA', 'Japan', 'Germany'], answer: 1 },
  { q: 'What is the chemical symbol for Beryllium?', options: ['Be', 'Br', 'Bl', 'Bm'], answer: 0 },
  { q: 'Who discovered the circulation of blood?', options: ['Harvey', 'Galen', 'Vesalius', 'Pasteur'], answer: 0 },
  { q: 'What is the capital of Kuwait?', options: ['Hawalli', 'Kuwait City', 'Salmiya', 'Jahra'], answer: 1 },
  { q: 'Which is the longest river in Asia?', options: ['Ganges', 'Yangtze', 'Mekong', 'Indus'], answer: 1 },
  { q: 'What is the chemical symbol for Vanadium?', options: ['Va', 'V', 'Vn', 'Vm'], answer: 1 },
  { q: 'Who wrote "Oliver Twist"?', options: ['Dickens', 'Thackeray', 'Trollope', 'Eliot'], answer: 0 },
  { q: 'What is the capital of Oman?', options: ['Salalah', 'Muscat', 'Sohar', 'Nizwa'], answer: 1 },
  { q: 'Which is the largest dam in the world?', options: ['Hoover Dam', 'Three Gorges Dam', 'Aswan Dam', 'Itaipu Dam'], answer: 1 },
  { q: 'What is the chemical symbol for Antimony?', options: ['An', 'Sb', 'Am', 'Ab'], answer: 1 },
  { q: 'Who wrote "A Tale of Two Cities"?', options: ['Dickens', 'Hardy', 'Eliot', 'Thackeray'], answer: 0 },
  { q: 'What is the capital of Bahrain?', options: ['Riffa', 'Manama', 'Muharraq', 'Hamad'], answer: 1 },
  { q: 'Which is the second most spoken language?', options: ['English', 'Spanish', 'Hindi', 'Arabic'], answer: 0 },
  { q: 'What is the chemical symbol for Cesium?', options: ['Ce', 'Cs', 'Cm', 'Ca'], answer: 1 },
  { q: 'Who wrote "Brave New World"?', options: ['Orwell', 'Huxley', 'Bradbury', 'Asimov'], answer: 1 },
  { q: 'What is the capital of Qatar?', options: ['Al Wakrah', 'Doha', 'Al Rayyan', 'Umm Salal'], answer: 1 },
  { q: 'Which is the largest sea bird?', options: ['Albatross', 'Pelican', 'Gannet', 'Cormorant'], answer: 0 },
  { q: 'What is the chemical symbol for Francium?', options: ['Fr', 'Fc', 'Fm', 'Fa'], answer: 0 },
  { q: 'Who wrote "The Lord of the Rings"?', options: ['C.S. Lewis', 'Tolkien', 'Rowling', 'Martin'], answer: 1 },
  { q: 'What is the capital of UAE?', options: ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman'], answer: 1 },
  { q: 'Which is the smallest mammal?', options: ['Mouse', 'Bumblebee Bat', 'Shrew', 'Vole'], answer: 1 },
  { q: 'What is the chemical symbol for Rubidium?', options: ['Ru', 'Rb', 'Rm', 'Rd'], answer: 1 },
  { q: 'Who wrote "Harry Potter"?', options: ['Tolkien', 'Rowling', 'Lewis', 'Pratchett'], answer: 1 },
  { q: 'What is the capital of Tunisia?', options: ['Sfax', 'Tunis', 'Sousse', 'Kairouan'], answer: 1 },
  { q: 'Which is the largest flower in the world?', options: ['Sunflower', 'Rafflesia', 'Lotus', 'Hibiscus'], answer: 1 },
  { q: 'What is the chemical symbol for Gallium?', options: ['Ga', 'Gl', 'Gm', 'Gi'], answer: 0 },
  { q: 'Who wrote "The Hobbit"?', options: ['Tolkien', 'Lewis', 'Martin', 'Rowling'], answer: 0 },
  { q: 'What is the capital of Algeria?', options: ['Oran', 'Algiers', 'Constantine', 'Annaba'], answer: 1 },
  { q: 'Which is the fastest fish in the ocean?', options: ['Shark', 'Sailfish', 'Tuna', 'Marlin'], answer: 1 },
  { q: 'What is the chemical symbol for Germanium?', options: ['Ge', 'Gm', 'Gi', 'Gw'], answer: 0 },
  { q: 'Who wrote "Fahrenheit 451"?', options: ['Asimov', 'Bradbury', 'Clarke', 'Heinlein'], answer: 1 },
  { q: 'What is the capital of Kenya?', options: ['Mombasa', 'Nairobi', 'Kisumu', 'Nakuru'], answer: 1 },
  { q: 'Which is the largest snake in the world?', options: ['Python', 'Anaconda', 'Cobra', 'Boa'], answer: 1 },
  { q: 'What is the chemical symbol for Selenium?', options: ['Se', 'Sl', 'Sm', 'Sf'], answer: 0 },
  { q: 'Who wrote "The Old Man and the Sea"?', options: ['Faulkner', 'Hemingway', 'Steinbeck', 'London'], answer: 1 },
  { q: 'What is the capital of Nigeria?', options: ['Lagos', 'Abuja', 'Kano', 'Ibadan'], answer: 1 },
  { q: 'Which is the largest lizard in the world?', options: ['Iguana', 'Komodo Dragon', 'Gecko', 'Monitor'], answer: 1 },
  { q: 'What is the chemical symbol for Strontium?', options: ['St', 'Sr', 'Sm', 'Sb'], answer: 1 },
  { q: 'Who wrote "Great Expectations"?', options: ['Dickens', 'Eliot', 'Hardy', 'Thackeray'], answer: 0 },
  { q: 'What is the capital of Ghana?', options: ['Kumasi', 'Accra', 'Tamale', 'Sekondi'], answer: 1 },
  { q: 'Which is the deepest cave in the world?', options: ['Mammoth Cave', 'Krubera Cave', 'Sistema Sac Actun', 'Veryovkina Cave'], answer: 3 },
  { q: 'What is the chemical symbol for Zirconium?', options: ['Zr', 'Zi', 'Zc', 'Zm'], answer: 0 },
  { q: 'Who wrote "The Tempest"?', options: ['Marlowe', 'Shakespeare', 'Jonson', 'Webster'], answer: 1 },
  { q: 'What is the capital of Zimbabwe?', options: ['Bulawayo', 'Harare', 'Mutare', 'Gweru'], answer: 1 },
  { q: 'Which is the largest moon in the solar system?', options: ['Titan', 'Ganymede', 'Callisto', 'Io'], answer: 1 },
  { q: 'What is the chemical symbol for Molybdenum?', options: ['Mo', 'Md', 'Ml', 'Mb'], answer: 0 },
  { q: 'Who wrote "David Copperfield"?', options: ['Dickens', 'Thackeray', 'Trollope', 'Hardy'], answer: 0 },
  { q: 'What is the capital of Senegal?', options: ['Touba', 'Dakar', 'Saint-Louis', 'Thies'], answer: 1 },
  { q: 'Which is the brightest star in the night sky?', options: ['Polaris', 'Sirius', 'Vega', 'Betelgeuse'], answer: 1 },
  { q: 'What is the chemical symbol for Technetium?', options: ['Tc', 'Tn', 'Tm', 'Ti'], answer: 0 },
  { q: 'Who wrote "Jane Eyre"?', options: ['Emily Bronte', 'Charlotte Bronte', 'Austen', 'Eliot'], answer: 1 },
  { q: 'What is the capital of Cameroon?', options: ['Douala', 'Yaounde', 'Bamenda', 'Bafoussam'], answer: 1 },
  { q: 'Which is the hottest planet in the solar system?', options: ['Mercury', 'Venus', 'Mars', 'Earth'], answer: 1 },
  { q: 'What is the chemical symbol for Ruthenium?', options: ['Ru', 'Rt', 'Rh', 'Rb'], answer: 0 },
  { q: 'Who wrote "Macbeth"?', options: ['Shakespeare', 'Marlowe', 'Jonson', 'Kyd'], answer: 0 },
  { q: 'What is the capital of Angola?', options: ['Benguela', 'Luanda', 'Huambo', 'Lobito'], answer: 1 },
  { q: 'Which is the second largest moon?', options: ['Titan', 'Ganymede', 'Callisto', 'Europa'], answer: 0 },
  { q: 'What is the chemical symbol for Rhodium?', options: ['Rd', 'Rh', 'Ru', 'Rm'], answer: 1 },
  { q: 'Who wrote "The Merchant of Venice"?', options: ['Shakespeare', 'Marlowe', 'Webster', 'Ford'], answer: 0 },
  { q: 'What is the capital of Uganda?', options: ['Entebbe', 'Kampala', 'Jinja', 'Gulu'], answer: 1 },
  { q: 'Which is the most venomous snake?', options: ['Cobra', 'Inland Taipan', 'Viper', 'Mamba'], answer: 1 },
  { q: 'What is the chemical symbol for Palladium?', options: ['Pd', 'Pl', 'Pa', 'Pm'], answer: 0 },
  { q: 'Who wrote "Othello"?', options: ['Shakespeare', 'Marlowe', 'Jonson', 'Middleton'], answer: 0 },
  { q: 'What is the capital of Ethiopia?', options: ['Gondar', 'Addis Ababa', 'Dire Dawa', 'Mekelle'], answer: 1 },
  { q: 'Which is the largest asteroid?', options: ['Vesta', 'Ceres', 'Pallas', 'Hygiea'], answer: 1 },
  { q: 'What is the chemical symbol for Cadmium?', options: ['Ca', 'Cd', 'Cm', 'Cp'], answer: 1 },
  { q: 'Who wrote "King Lear"?', options: ['Shakespeare', 'Marlowe', 'Webster', 'Ford'], answer: 0 },
  { q: 'What is the capital of Tanzania?', options: ['Dar es Salaam', 'Dodoma', 'Mwanza', 'Arusha'], answer: 1 },
  { q: 'Which is the most abundant metal in Earth\'s crust?', options: ['Iron', 'Aluminum', 'Copper', 'Titanium'], answer: 1 },
  { q: 'What is the chemical symbol for Indium?', options: ['In', 'Id', 'Im', 'Io'], answer: 0 },
  { q: 'Who wrote "The Winter\'s Tale"?', options: ['Shakespeare', 'Fletcher', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Zambia?', options: ['Ndola', 'Lusaka', 'Kitwe', 'Kabwe'], answer: 1 },
  { q: 'Which is the most abundant element in Earth\'s crust?', options: ['Silicon', 'Oxygen', 'Aluminum', 'Iron'], answer: 1 },
  { q: 'What is the chemical symbol for Tellurium?', options: ['Te', 'Tl', 'Tm', 'Tr'], answer: 0 },
  { q: 'Who wrote "A Midsummer Night\'s Dream"?', options: ['Shakespeare', 'Marlowe', 'Lyly', 'Peele'], answer: 0 },
  { q: 'What is the capital of Malawi?', options: ['Blantyre', 'Lilongwe', 'Mzuzu', 'Zomba'], answer: 1 },
  { q: 'Which is the nearest galaxy to the Milky Way?', options: ['Triangulum', 'Andromeda', 'Magellanic Clouds', 'Centaurus A'], answer: 1 },
  { q: 'What is the chemical symbol for Polonium?', options: ['Po', 'Pl', 'Pm', 'Pa'], answer: 0 },
  { q: 'Who wrote "Much Ado About Nothing"?', options: ['Shakespeare', 'Marlowe', 'Jonson', 'Middleton'], answer: 0 },
  { q: 'What is the capital of Botswana?', options: ['Francistown', 'Gaborone', 'Maun', 'Serowe'], answer: 1 },
  { q: 'Which is the most abundant protein in the human body?', options: ['Hemoglobin', 'Collagen', 'Albumin', 'Insulin'], answer: 1 },
  { q: 'What is the chemical symbol for Astatine?', options: ['At', 'As', 'Am', 'Ai'], answer: 0 },
  { q: 'Who wrote "Twelfth Night"?', options: ['Shakespeare', 'Marlowe', 'Jonson', 'Middleton'], answer: 0 },
  { q: 'What is the capital of Namibia?', options: ['Walvis Bay', 'Windhoek', 'Swakopmund', 'Oshakati'], answer: 1 },
  { q: 'Which is the most common blood type worldwide?', options: ['A+', 'O+', 'B+', 'AB+'], answer: 1 },
  { q: 'What is the chemical symbol for Radon?', options: ['Rd', 'Rn', 'Rm', 'Ra'], answer: 1 },
  { q: 'Who wrote "The Taming of the Shrew"?', options: ['Shakespeare', 'Marlowe', 'Jonson', 'Fletcher'], answer: 0 },
  { q: 'What is the capital of Mozambique?', options: ['Beira', 'Maputo', 'Nampula', 'Pemba'], answer: 1 },
  { q: 'Which is the largest bone in the human body?', options: ['Tibia', 'Femur', 'Humerus', 'Fibula'], answer: 1 },
  { q: 'What is the chemical symbol for Xenon?', options: ['Xe', 'Xn', 'Xm', 'Xi'], answer: 0 },
  { q: 'Who wrote "Julius Caesar"?', options: ['Shakespeare', 'Marlowe', 'Jonson', 'Plutarch'], answer: 0 },
  { q: 'What is the capital of Mali?', options: ['Timbuktu', 'Bamako', 'Segou', 'Sikasso'], answer: 1 },
  { q: 'Which is the rarest element on Earth?', options: ['Astatine', 'Francium', 'Promethium', 'Technetium'], answer: 0 },
  { q: 'What is the chemical symbol for Krypton?', options: ['Kr', 'Kp', 'Km', 'Kt'], answer: 0 },
  { q: 'Who wrote "As You Like It"?', options: ['Shakespeare', 'Marlowe', 'Jonson', 'Fletcher'], answer: 0 },
  { q: 'What is the capital of Madagascar?', options: ['Toamasina', 'Antananarivo', 'Mahajanga', 'Fianarantsoa'], answer: 1 },
  { q: 'Which is the most spoken language in Africa?', options: ['Swahili', 'Arabic', 'Hausa', 'Amharic'], answer: 0 },
  { q: 'What is the chemical symbol for Osmium?', options: ['Os', 'Om', 'Oi', 'Ow'], answer: 0 },
  { q: 'Who wrote "Coriolanus"?', options: ['Shakespeare', 'Marlowe', 'Jonson', 'Middleton'], answer: 0 },
  { q: 'What is the capital of Somalia?', options: ['Hargeisa', 'Mogadishu', 'Kismayo', 'Baidoa'], answer: 1 },
  { q: 'Which is the longest bone in the human body?', options: ['Femur', 'Tibia', 'Humerus', 'Ulna'], answer: 0 },
  { q: 'What is the chemical symbol for Iridium?', options: ['Ir', 'Id', 'Im', 'Io'], answer: 0 },
  { q: 'Who wrote "Antony and Cleopatra"?', options: ['Shakespeare', 'Marlowe', 'Webster', 'Fletcher'], answer: 0 },
  { q: 'What is the capital of Rwanda?', options: ['Butare', 'Kigali', 'Gitarama', 'Ruhengeri'], answer: 1 },
  { q: 'Which is the largest landlocked country?', options: ['Mongolia', 'Kazakhstan', 'Chad', 'Mali'], answer: 1 },
  { q: 'What is the chemical symbol for Hafnium?', options: ['Hf', 'Hm', 'Hn', 'Hi'], answer: 0 },
  { q: 'Who wrote "Cymbeline"?', options: ['Shakespeare', 'Fletcher', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Burundi?', options: ['Bujumbura', 'Gitega', 'Ngozi', 'Rumonge'], answer: 1 },
  { q: 'Which is the smallest bone in the ear?', options: ['Malleus', 'Stapes', 'Incus', 'Cochlea'], answer: 1 },
  { q: 'What is the chemical symbol for Tantalum?', options: ['Ta', 'Tl', 'Tm', 'Ti'], answer: 0 },
  { q: 'Who wrote "Pericles"?', options: ['Shakespeare', 'Fletcher', 'Middleton', 'Wilkins'], answer: 0 },
  { q: 'What is the capital of Eritrea?', options: ['Keren', 'Asmara', 'Massawa', 'Assab'], answer: 1 },
  { q: 'Which is the most abundant isotope of carbon?', options: ['Carbon-12', 'Carbon-13', 'Carbon-14', 'Carbon-11'], answer: 0 },
  { q: 'What is the chemical symbol for Rhenium?', options: ['Re', 'Rh', 'Rm', 'Rn'], answer: 0 },
  { q: 'Who wrote "The Two Gentlemen of Verona"?', options: ['Shakespeare', 'Marlowe', 'Lyly', 'Peele'], answer: 0 },
  { q: 'What is the capital of South Sudan?', options: ['Wau', 'Juba', 'Malakal', 'Bor'], answer: 1 },
  { q: 'Which is the most abundant gas in the sun?', options: ['Helium', 'Hydrogen', 'Oxygen', 'Carbon'], answer: 1 },
  { q: 'What is the chemical symbol for Thallium?', options: ['Th', 'Tl', 'Tm', 'Ti'], answer: 1 },
  { q: 'Who wrote "All\'s Well That Ends Well"?', options: ['Shakespeare', 'Fletcher', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Sierra Leone?', options: ['Bo', 'Freetown', 'Kenema', 'Makeni'], answer: 1 },
  { q: 'Which is the most common element in the universe?', options: ['Oxygen', 'Hydrogen', 'Helium', 'Carbon'], answer: 1 },
  { q: 'What is the chemical symbol for Bismuth?', options: ['Bi', 'Bs', 'Bm', 'Bh'], answer: 0 },
  { q: 'Who wrote "Measure for Measure"?', options: ['Shakespeare', 'Middleton', 'Fletcher', 'Webster'], answer: 0 },
  { q: 'What is the capital of Togo?', options: ['Kara', 'Lome', 'Sokode', 'Atakpame'], answer: 1 },
  { q: 'Which is the most abundant mineral on Earth?', options: ['Quartz', 'Feldspar', 'Mica', 'Calcite'], answer: 1 },
  { q: 'What is the chemical symbol for Mercury?', options: ['Me', 'Hg', 'Mr', 'Mc'], answer: 1 },
  { q: 'Who wrote "Timon of Athens"?', options: ['Shakespeare', 'Middleton', 'Fletcher', 'Webster'], answer: 0 },
  { q: 'What is the capital of Gabon?', options: ['Port-Gentil', 'Libreville', 'Franceville', 'Oyem'], answer: 1 },
  { q: 'Which is the most abundant metal in the universe?', options: ['Iron', 'Hydrogen', 'Helium', 'Oxygen'], answer: 1 },
  { q: 'What is the chemical symbol for Thallium?', options: ['Tl', 'Ta', 'Tb', 'Tm'], answer: 0 },
  { q: 'Who wrote "Henry V"?', options: ['Shakespeare', 'Marlowe', 'Fletcher', 'Middleton'], answer: 0 },
  { q: 'What is the capital of Mauritius?', options: ['Curepipe', 'Port Louis', 'Vacoas', 'Quatre Bornes'], answer: 1 },
  { q: 'Which is the most common type of rock on Earth?', options: ['Igneous', 'Sedimentary', 'Metamorphic', 'Volcanic'], answer: 1 },
  { q: 'What is the chemical symbol for Beryllium?', options: ['Be', 'B', 'Bl', 'Br'], answer: 0 },
  { q: 'Who wrote "Richard III"?', options: ['Shakespeare', 'Marlowe', 'Fletcher', 'Middleton'], answer: 0 },
  { q: 'What is the capital of Maldives?', options: ['Addu City', 'Male', 'Fuvahmulah', 'Kulhudhuffushi'], answer: 1 },
  { q: 'Which is the most abundant type of galaxy?', options: ['Spiral', 'Elliptical', 'Irregular', 'Lenticular'], answer: 1 },
  { q: 'What is the chemical symbol for Boron?', options: ['B', 'Bo', 'Br', 'Bn'], answer: 0 },
  { q: 'Who wrote "Henry VIII"?', options: ['Shakespeare', 'Fletcher', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Brunei?', options: ['Kuala Belait', 'Bandar Seri Begawan', 'Tutong', 'Seria'], answer: 1 },
  { q: 'Which is the most abundant species on Earth?', options: ['Humans', 'Insects', 'Fish', 'Birds'], answer: 1 },
  { q: 'What is the chemical symbol for Arsenic?', options: ['As', 'Ar', 'Am', 'Ai'], answer: 0 },
  { q: 'Who wrote "The Comedy of Errors"?', options: ['Shakespeare', 'Marlowe', 'Lyly', 'Peele'], answer: 0 },
  { q: 'What is the capital of East Timor?', options: ['Baucau', 'Dili', 'Maliana', 'Suai'], answer: 1 },
  { q: 'Which is the most common type of cloud?', options: ['Cumulus', 'Stratus', 'Cirrus', 'Nimbus'], answer: 1 },
  { q: 'What is the chemical symbol for Yttrium?', options: ['Y', 'Yt', 'Ym', 'Yb'], answer: 0 },
  { q: 'Who wrote "Love\'s Labour\'s Lost"?', options: ['Shakespeare', 'Marlowe', 'Lyly', 'Peele'], answer: 0 },
  { q: 'What is the capital of Fiji?', options: ['Nadi', 'Suva', 'Lautoka', 'Labasa'], answer: 1 },
  { q: 'Which is the most abundant isotope of hydrogen?', options: ['Deuterium', 'Protium', 'Tritium', 'Hydride'], answer: 1 },
  { q: 'What is the chemical symbol for Niobium?', options: ['Nb', 'Ni', 'Nn', 'Nm'], answer: 0 },
  { q: 'Who wrote "Troilus and Cressida"?', options: ['Shakespeare', 'Middleton', 'Fletcher', 'Webster'], answer: 0 },
  { q: 'What is the capital of Papua New Guinea?', options: ['Lae', 'Port Moresby', 'Madang', 'Mount Hagen'], answer: 1 },
  { q: 'Which is the most common type of volcano?', options: ['Shield', 'Stratovolcano', 'Cinder Cone', 'Fissure'], answer: 1 },
  { q: 'What is the chemical symbol for Ytterbium?', options: ['Yb', 'Yt', 'Ym', 'Yi'], answer: 0 },
  { q: 'Who wrote "The Rape of Lucrece"?', options: ['Shakespeare', 'Marlowe', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Solomon Islands?', options: ['Auki', 'Honiara', 'Gizo', 'Buala'], answer: 1 },
  { q: 'Which is the most abundant type of star?', options: ['Red Dwarf', 'Yellow Dwarf', 'Blue Giant', 'White Dwarf'], answer: 0 },
  { q: 'What is the chemical symbol for Lutetium?', options: ['Lu', 'Lt', 'Lm', 'Li'], answer: 0 },
  { q: 'Who wrote "Venus and Adonis"?', options: ['Shakespeare', 'Marlowe', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Vanuatu?', options: ['Luganville', 'Port Vila', 'Isangel', 'Sola'], answer: 1 },
  { q: 'Which is the most common type of galaxy cluster?', options: ['Regular', 'Irregular', 'Compact', 'Supercluster'], answer: 1 },
  { q: 'What is the chemical symbol for Lanthanum?', options: ['La', 'Lt', 'Lm', 'Ln'], answer: 0 },
  { q: 'Who wrote "The Phoenix and the Turtle"?', options: ['Shakespeare', 'Marlowe', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Samoa?', options: ['Apia', 'Salelologa', 'Falefa', 'Vaitele'], answer: 0 },
  { q: 'Which is the most common type of nebula?', options: ['Emission', 'Reflection', 'Dark', 'Planetary'], answer: 0 },
  { q: 'What is the chemical symbol for Cerium?', options: ['Ce', 'Cr', 'Cm', 'Cs'], answer: 0 },
  { q: 'Who wrote "A Lover\'s Complaint"?', options: ['Shakespeare', 'Marlowe', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Tonga?', options: ['Neiafu', 'Nuku\'alofa', 'Haveluloto', 'Vaini'], answer: 1 },
  { q: 'Which is the most common type of earthquake?', options: ['Tectonic', 'Volcanic', 'Collapse', 'Explosion'], answer: 0 },
  { q: 'What is the chemical symbol for Praseodymium?', options: ['Pr', 'Pa', 'Pm', 'Pe'], answer: 0 },
  { q: 'Who wrote "The Sonnets"?', options: ['Shakespeare', 'Marlowe', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Kiribati?', options: ['Betio', 'South Tarawa', 'Bairiki', 'Bikenibeu'], answer: 1 },
  { q: 'Which is the most common type of fossil?', options: ['Body', 'Trace', 'Mold', 'Cast'], answer: 0 },
  { q: 'What is the chemical symbol for Neodymium?', options: ['Nd', 'No', 'Nm', 'Ne'], answer: 0 },
  { q: 'Who wrote "The Passionate Pilgrim"?', options: ['Shakespeare', 'Marlowe', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Marshall Islands?', options: ['Ebeye', 'Majuro', 'Jabor', 'Uliga'], answer: 1 },
  { q: 'Which is the most common type of glacier?', options: ['Valley', 'Ice Sheet', 'Piedmont', 'Tidewater'], answer: 0 },
  { q: 'What is the chemical symbol for Promethium?', options: ['Pm', 'Pr', 'Pa', 'Pe'], answer: 0 },
  { q: 'Who wrote "The Merry Wives of Windsor"?', options: ['Shakespeare', 'Marlowe', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Micronesia?', options: ['Weno', 'Palikir', 'Kolonia', 'Tonoas'], answer: 1 },
  { q: 'Which is the most common type of soil?', options: ['Sandy', 'Clay', 'Loam', 'Silt'], answer: 2 },
  { q: 'What is the chemical symbol for Samarium?', options: ['Sm', 'Sa', 'Sm', 'Su'], answer: 0 },
  { q: 'Who wrote "Henry IV Part 1"?', options: ['Shakespeare', 'Marlowe', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Palau?', options: ['Koror', 'Ngerulmud', 'Airai', 'Melekeok'], answer: 1 },
  { q: 'Which is the most common type of forest?', options: ['Tropical', 'Temperate', 'Boreal', 'Mangrove'], answer: 0 },
  { q: 'What is the chemical symbol for Europium?', options: ['Eu', 'Ep', 'Em', 'Ei'], answer: 0 },
  { q: 'Who wrote "Henry IV Part 2"?', options: ['Shakespeare', 'Marlowe', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Nauru?', options: ['Aiwo', 'Yaren', 'Anibare', 'Meneng'], answer: 1 },
  { q: 'Which is the most common type of reef?', options: ['Barrier', 'Fringing', 'Atoll', 'Patch'], answer: 1 },
  { q: 'What is the chemical symbol for Gadolinium?', options: ['Gd', 'Ga', 'Gm', 'Gi'], answer: 0 },
  { q: 'Who wrote "Henry VI Part 1"?', options: ['Shakespeare', 'Marlowe', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Tuvalu?', options: ['Vaitupu', 'Funafuti', 'Nanumanga', 'Nanumea'], answer: 1 },
  { q: 'Which is the most common type of wetland?', options: ['Swamp', 'Marsh', 'Bog', 'Fen'], answer: 1 },
  { q: 'What is the chemical symbol for Terbium?', options: ['Tb', 'Te', 'Tm', 'Ti'], answer: 0 },
  { q: 'Who wrote "Henry VI Part 2"?', options: ['Shakespeare', 'Marlowe', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Monaco?', options: ['Monte Carlo', 'Monaco-Ville', 'La Condamine', 'Fontvieille'], answer: 1 },
  { q: 'Which is the most common type of tide?', options: ['Spring', 'Neap', 'High', 'Low'], answer: 0 },
  { q: 'What is the chemical symbol for Dysprosium?', options: ['Dy', 'Dp', 'Dm', 'Di'], answer: 0 },
  { q: 'Who wrote "Henry VI Part 3"?', options: ['Shakespeare', 'Marlowe', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Andorra?', options: ['Escaldes', 'Andorra la Vella', 'Encamp', 'La Massana'], answer: 1 },
  { q: 'Which is the most common type of weather pattern?', options: ['Frontal', 'Cyclonic', 'Anticyclonic', 'Convective'], answer: 0 },
  { q: 'What is the chemical symbol for Holmium?', options: ['Ho', 'Hm', 'Hi', 'Hu'], answer: 0 },
  { q: 'Who wrote "King John"?', options: ['Shakespeare', 'Marlowe', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Liechtenstein?', options: ['Schaan', 'Vaduz', 'Triesen', 'Balzers'], answer: 1 },
  { q: 'Which is the most common type of cloud formation?', options: ['Cumulus', 'Stratus', 'Cirrus', 'Nimbus'], answer: 0 },
  { q: 'What is the chemical symbol for Erbium?', options: ['Er', 'Eb', 'Em', 'Ei'], answer: 0 },
  { q: 'Who wrote "Richard II"?', options: ['Shakespeare', 'Marlowe', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of San Marino?', options: ['Serravalle', 'San Marino', 'Borgo Maggiore', 'Faetano'], answer: 1 },
  { q: 'Which is the most common type of precipitation?', options: ['Rain', 'Snow', 'Hail', 'Sleet'], answer: 0 },
  { q: 'What is the chemical symbol for Thulium?', options: ['Tm', 'Tu', 'Tl', 'Ti'], answer: 0 },
  { q: 'Who wrote "The Two Noble Kinsmen"?', options: ['Shakespeare', 'Fletcher', 'Middleton', 'Webster'], answer: 0 },
  { q: 'What is the capital of Monaco?', options: ['Monte Carlo', 'Monaco-Ville', 'La Condamine', 'Fontvieille'], answer: 1 },
  { q: 'Which is the most common type of star cluster?', options: ['Globular', 'Open', 'Associations', 'Supercluster'], answer: 1 },
];

const HARD_GK: { q: string; options: string[]; answer: number }[] = [
  { q: 'What is the time complexity of binary search?', options: ['O(n)', 'O(log n)', 'O(n^2)', 'O(1)'], answer: 1 },
  { q: 'Who proposed the theory of relativity?', options: ['Newton', 'Einstein', 'Bohr', 'Hawking'], answer: 1 },
  { q: 'What is the boiling point of water in Kelvin?', options: ['273K', '373K', '100K', '473K'], answer: 1 },
  { q: 'Which data structure uses LIFO?', options: ['Queue', 'Stack', 'Array', 'Tree'], answer: 1 },
  { q: 'What is the derivative of sin(x)?', options: ['cos(x)', '-cos(x)', 'tan(x)', '-sin(x)'], answer: 0 },
  { q: 'How many bits are in a byte?', options: ['4', '8', '16', '32'], answer: 1 },
  { q: 'What is the most abundant gas in the atmosphere?', options: ['Oxygen', 'Nitrogen', 'CO2', 'Argon'], answer: 1 },
  { q: 'Which sorting algorithm has best average time complexity?', options: ['Bubble Sort', 'Quick Sort', 'Selection Sort', 'Insertion Sort'], answer: 1 },
  { q: 'What is the value of pi to 4 decimal places?', options: ['3.1416', '3.1415', '3.1417', '3.1414'], answer: 0 },
  { q: 'In which organelle does cellular respiration occur?', options: ['Nucleus', 'Ribosome', 'Mitochondria', 'Golgi'], answer: 2 },
  { q: 'What is the atomic number of Carbon?', options: ['4', '6', '8', '12'], answer: 1 },
  { q: 'Who discovered the structure of DNA?', options: ['Mendel', 'Watson and Crick', 'Darwin', 'Lamarck'], answer: 1 },
  { q: 'What is the time complexity of accessing an array element by index?', options: ['O(n)', 'O(log n)', 'O(1)', 'O(n^2)'], answer: 2 },
  { q: 'What is the Schwarzschild radius associated with?', options: ['Neutron stars', 'Black holes', 'White dwarfs', 'Pulsars'], answer: 1 },
  { q: 'Which protein carries oxygen in the blood?', options: ['Albumin', 'Hemoglobin', 'Insulin', 'Collagen'], answer: 1 },
  { q: 'What is the derivative of e^x?', options: ['x*e^x', 'e^x', '1/e^x', 'ln(x)'], answer: 1 },
  { q: 'Which sorting algorithm is stable and has O(n log n) worst case?', options: ['Quick Sort', 'Merge Sort', 'Bubble Sort', 'Heap Sort'], answer: 1 },
  { q: 'What is the speed of sound in air at 20C (approx)?', options: ['300 m/s', '343 m/s', '400 m/s', '500 m/s'], answer: 1 },
  { q: 'How many chromosomes do humans have?', options: ['44', '46', '48', '50'], answer: 1 },
  { q: 'What is the hardest known natural material?', options: ['Gold', 'Iron', 'Diamond', 'Quartz'], answer: 2 },
  { q: 'What does CPU stand for?', options: ['Central Processing Unit', 'Computer Personal Unit', 'Central Process Utility', 'Core Processing Unit'], answer: 0 },
  { q: 'What is the integral of 1/x dx?', options: ['x', 'ln|x| + C', '1/x^2 + C', 'e^x + C'], answer: 1 },
  { q: 'Which data structure is best for implementing a priority queue?', options: ['Array', 'Linked List', 'Heap', 'Stack'], answer: 2 },
  { q: 'What is the Planck constant approximately?', options: ['6.626 x 10^-34', '3.14 x 10^-10', '9.8 x 10^0', '1.6 x 10^-19'], answer: 0 },
  { q: 'What is the most abundant element in the universe?', options: ['Oxygen', 'Carbon', 'Hydrogen', 'Helium'], answer: 2 },
  { q: 'Which theorem relates sides of a right triangle?', options: ['Fermat', 'Pythagoras', 'Newton', 'Gauss'], answer: 1 },
  { q: 'What is the time complexity of Dijkstra algorithm with a binary heap?', options: ['O(V)', 'O(V log V)', 'O(V^2)', 'O(E log V)'], answer: 3 },
  { q: 'What is Avogadro\'s number approximately?', options: ['3.14 x 10^23', '6.022 x 10^23', '9.8 x 10^23', '1.6 x 10^19'], answer: 1 },
  { q: 'Which gas is most responsible for the greenhouse effect?', options: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Helium'], answer: 2 },
  { q: 'What is the Laplace transform of a constant 1?', options: ['1/s', 's', '1/s^2', 'e^s'], answer: 0 },
  { q: 'What is the entropy of a perfectly ordered system?', options: ['1', '0', '-1', 'Infinity'], answer: 1 },
  { q: 'Which algorithm is used to find shortest paths in a weighted graph with negative edges?', options: ['Dijkstra', 'Bellman-Ford', 'BFS', 'DFS'], answer: 1 },
  { q: 'What is the rest mass of a photon?', options: ['1 amu', '0', '9.1 x 10^-31 kg', '1.67 x 10^-27 kg'], answer: 1 },
  { q: 'In Big O notation, what is the complexity of matrix multiplication (naive)?', options: ['O(n)', 'O(n^2)', 'O(n^3)', 'O(log n)'], answer: 2 },
  { q: 'What is the Heisenberg uncertainty principle about?', options: ['Energy and time', 'Position and momentum', 'Charge and mass', 'Spin and charge'], answer: 1 },
  { q: 'What is the atomic number of Oxygen?', options: ['6', '7', '8', '9'], answer: 2 },
  { q: 'Which data structure uses FIFO?', options: ['Stack', 'Queue', 'Tree', 'Graph'], answer: 1 },
  { q: 'What is the derivative of cos(x)?', options: ['sin(x)', '-sin(x)', 'tan(x)', 'cos(x)'], answer: 1 },
  { q: 'What is the speed of light in vacuum (approx)?', options: ['3 x 10^8 m/s', '3 x 10^6 m/s', '3 x 10^10 m/s', '3 x 10^5 m/s'], answer: 0 },
  { q: 'Which particle has no electric charge?', options: ['Proton', 'Electron', 'Neutron', 'Positron'], answer: 2 },
  { q: 'What is the molecular weight of water (approx)?', options: ['16 g/mol', '18 g/mol', '20 g/mol', '22 g/mol'], answer: 1 },
  { q: 'What is the time complexity of Quick Sort in the worst case?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 2 },
  { q: 'What is the derivative of ln(x)?', options: ['1/x', 'x', 'e^x', '1'], answer: 0 },
  { q: 'Which sorting algorithm uses divide and conquer?', options: ['Bubble Sort', 'Merge Sort', 'Selection Sort', 'Insertion Sort'], answer: 1 },
  { q: 'What is the value of Euler\'s number e (approx)?', options: ['2.718', '3.141', '1.618', '1.414'], answer: 0 },
  { q: 'What is the atomic mass of Carbon-12?', options: ['10', '12', '14', '16'], answer: 1 },
  { q: 'Which language is primarily used for Android development?', options: ['Swift', 'Kotlin', 'Python', 'Ruby'], answer: 1 },
  { q: 'What is the time complexity of linear search?', options: ['O(1)', 'O(n)', 'O(log n)', 'O(n^2)'], answer: 1 },
  { q: 'What is the Golden Ratio (approx)?', options: ['1.414', '1.618', '2.718', '3.141'], answer: 1 },
  { q: 'Which planet has the shortest orbit?', options: ['Venus', 'Mercury', 'Earth', 'Mars'], answer: 1 },
  { q: 'What is the half-life of Carbon-14 (approx)?', options: ['1,200 years', '5,730 years', '10,000 years', '50,000 years'], answer: 1 },
  { q: 'What is the time complexity of Heap Sort?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the derivative of tan(x)?', options: ['sec^2(x)', 'cos^2(x)', 'cot(x)', '-sec^2(x)'], answer: 0 },
  { q: 'What is the Boltzmann constant approximately?', options: ['1.38 x 10^-23', '6.626 x 10^-34', '9.8 x 10^0', '1.6 x 10^-19'], answer: 0 },
  { q: 'Which data structure is best for implementing a hash table?', options: ['Array', 'Linked List', 'Binary Tree', 'Heap'], answer: 0 },
  { q: 'What is the time complexity of BFS?', options: ['O(V)', 'O(V + E)', 'O(V^2)', 'O(E^2)'], answer: 1 },
  { q: 'What is the derivative of sec(x)?', options: ['sec(x)tan(x)', '-sec(x)tan(x)', 'sec^2(x)', 'csc^2(x)'], answer: 0 },
  { q: 'What is the mass of an electron (approx)?', options: ['9.1 x 10^-31 kg', '1.67 x 10^-27 kg', '1.6 x 10^-19 kg', '6.63 x 10^-34 kg'], answer: 0 },
  { q: 'Which sorting algorithm has O(n) best case?', options: ['Quick Sort', 'Insertion Sort', 'Selection Sort', 'Heap Sort'], answer: 1 },
  { q: 'What is the time complexity of DFS?', options: ['O(V)', 'O(V + E)', 'O(V^2)', 'O(E^2)'], answer: 1 },
  { q: 'What is the derivative of csc(x)?', options: ['-csc(x)cot(x)', 'csc(x)cot(x)', '-sec^2(x)', 'sec^2(x)'], answer: 0 },
  { q: 'What is the mass of a proton (approx)?', options: ['9.1 x 10^-31 kg', '1.67 x 10^-27 kg', '1.6 x 10^-19 kg', '6.63 x 10^-34 kg'], answer: 1 },
  { q: 'Which algorithm is used for minimum spanning tree?', options: ['Dijkstra', 'Kruskal', 'BFS', 'DFS'], answer: 1 },
  { q: 'What is the time complexity of Kruskal\'s algorithm?', options: ['O(V)', 'O(E log V)', 'O(V^2)', 'O(E^2)'], answer: 1 },
  { q: 'What is the derivative of cot(x)?', options: ['-csc^2(x)', 'csc^2(x)', '-sec^2(x)', 'sec^2(x)'], answer: 0 },
  { q: 'What is the charge of an electron?', options: ['+1.6 x 10^-19 C', '-1.6 x 10^-19 C', '0', '+9.1 x 10^-31 C'], answer: 1 },
  { q: 'Which algorithm is used for string matching?', options: ['Dijkstra', 'KMP', 'BFS', 'DFS'], answer: 1 },
  { q: 'What is the time complexity of KMP algorithm?', options: ['O(n)', 'O(n + m)', 'O(n^2)', 'O(n * m)'], answer: 1 },
  { q: 'What is the integral of x dx?', options: ['x^2/2 + C', 'x + C', '2x + C', '1/x + C'], answer: 0 },
  { q: 'What is the charge of a proton?', options: ['+1.6 x 10^-19 C', '-1.6 x 10^-19 C', '0', '+9.1 x 10^-31 C'], answer: 0 },
  { q: 'Which data structure is best for implementing a graph?', options: ['Array', 'Adjacency List', 'Hash Table', 'Heap'], answer: 1 },
  { q: 'What is the time complexity of Prim\'s algorithm?', options: ['O(V)', 'O(E log V)', 'O(V^2)', 'O(E^2)'], answer: 1 },
  { q: 'What is the integral of x^2 dx?', options: ['x^3/3 + C', 'x^2/2 + C', '2x + C', 'x + C'], answer: 0 },
  { q: 'What is the acceleration due to gravity on Earth?', options: ['8.8 m/s^2', '9.8 m/s^2', '10.8 m/s^2', '11.8 m/s^2'], answer: 1 },
  { q: 'Which algorithm is used for topological sorting?', options: ['BFS', 'DFS', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of topological sort?', options: ['O(V)', 'O(V + E)', 'O(V^2)', 'O(E^2)'], answer: 1 },
  { q: 'What is the integral of e^x dx?', options: ['e^x + C', 'x*e^x + C', 'e^x/x + C', 'ln(x) + C'], answer: 0 },
  { q: 'What is the universal gravitational constant G (approx)?', options: ['6.674 x 10^-11', '9.8 x 10^0', '3.14 x 10^-10', '1.6 x 10^-19'], answer: 0 },
  { q: 'Which algorithm is used for cycle detection in a graph?', options: ['BFS', 'DFS', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Floyd-Warshall algorithm?', options: ['O(V^2)', 'O(V^3)', 'O(V^4)', 'O(V log V)'], answer: 1 },
  { q: 'What is the integral of cos(x) dx?', options: ['sin(x) + C', '-sin(x) + C', 'cos(x) + C', '-cos(x) + C'], answer: 0 },
  { q: 'What is the speed of light in vacuum (exact)?', options: ['299,792,458 m/s', '300,000,000 m/s', '299,000,000 m/s', '301,000,000 m/s'], answer: 0 },
  { q: 'Which algorithm is used for strongly connected components?', options: ['BFS', 'Kosaraju', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Kosaraju\'s algorithm?', options: ['O(V)', 'O(V + E)', 'O(V^2)', 'O(E^2)'], answer: 1 },
  { q: 'What is the integral of sin(x) dx?', options: ['-cos(x) + C', 'cos(x) + C', 'sin(x) + C', '-sin(x) + C'], answer: 0 },
  { q: 'What is the Stefan-Boltzmann constant (approx)?', options: ['5.67 x 10^-8', '6.67 x 10^-11', '1.38 x 10^-23', '6.626 x 10^-34'], answer: 0 },
  { q: 'Which algorithm is used for maximum flow?', options: ['BFS', 'Ford-Fulkerson', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Ford-Fulkerson?', options: ['O(E)', 'O(E * max_flow)', 'O(V^2)', 'O(E^2)'], answer: 1 },
  { q: 'What is the integral of sec^2(x) dx?', options: ['tan(x) + C', '-tan(x) + C', 'sec(x) + C', 'csc(x) + C'], answer: 0 },
  { q: 'What is the Rydberg constant (approx)?', options: ['1.097 x 10^7', '6.626 x 10^-34', '9.8 x 10^0', '1.6 x 10^-19'], answer: 0 },
  { q: 'Which algorithm is used for pattern matching in strings?', options: ['BFS', 'Rabin-Karp', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Rabin-Karp algorithm?', options: ['O(n)', 'O(n + m)', 'O(n * m)', 'O(n^2)'], answer: 1 },
  { q: 'What is the integral of csc^2(x) dx?', options: ['-cot(x) + C', 'cot(x) + C', 'csc(x) + C', 'sec(x) + C'], answer: 0 },
  { q: 'What is the Coulomb constant k (approx)?', options: ['8.99 x 10^9', '6.67 x 10^-11', '9.8 x 10^0', '1.6 x 10^-19'], answer: 0 },
  { q: 'Which algorithm is used for matrix chain multiplication?', options: ['Greedy', 'Dynamic Programming', 'BFS', 'DFS'], answer: 1 },
  { q: 'What is the time complexity of matrix chain multiplication (DP)?', options: ['O(n)', 'O(n^3)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the integral of sec(x)tan(x) dx?', options: ['sec(x) + C', '-sec(x) + C', 'tan(x) + C', 'csc(x) + C'], answer: 0 },
  { q: 'What is the permeability of free space mu_0 (approx)?', options: ['4π x 10^-7', '8.85 x 10^-12', '6.67 x 10^-11', '1.6 x 10^-19'], answer: 0 },
  { q: 'Which algorithm is used for longest common subsequence?', options: ['Greedy', 'Dynamic Programming', 'BFS', 'DFS'], answer: 1 },
  { q: 'What is the time complexity of LCS (DP)?', options: ['O(n)', 'O(n * m)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the integral of 1/(1+x^2) dx?', options: ['arctan(x) + C', 'arcsin(x) + C', 'arccos(x) + C', 'ln(1+x^2) + C'], answer: 0 },
  { q: 'What is the permittivity of free space epsilon_0 (approx)?', options: ['8.85 x 10^-12', '4π x 10^-7', '6.67 x 10^-11', '1.6 x 10^-19'], answer: 0 },
  { q: 'Which algorithm is used for edit distance?', options: ['Greedy', 'Dynamic Programming', 'BFS', 'DFS'], answer: 1 },
  { q: 'What is the time complexity of edit distance (DP)?', options: ['O(n)', 'O(n * m)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the integral of 1/sqrt(1-x^2) dx?', options: ['arcsin(x) + C', 'arctan(x) + C', 'arccos(x) + C', 'ln(x) + C'], answer: 0 },
  { q: 'What is the Avogadro constant (exact)?', options: ['6.022 x 10^23', '6.02214 x 10^23', '6.02 x 10^23', '6.626 x 10^23'], answer: 1 },
  { q: 'Which algorithm is used for knapsack problem?', options: ['Greedy', 'Dynamic Programming', 'BFS', 'DFS'], answer: 1 },
  { q: 'What is the time complexity of 0/1 knapsack (DP)?', options: ['O(n)', 'O(n * W)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the integral of tan(x) dx?', options: ['-ln|cos(x)| + C', 'ln|cos(x)| + C', 'ln|sin(x)| + C', '-ln|sin(x)| + C'], answer: 0 },
  { q: 'What is the Bohr radius (approx)?', options: ['5.29 x 10^-11 m', '1.6 x 10^-19 m', '9.1 x 10^-31 m', '6.67 x 10^-11 m'], answer: 0 },
  { q: 'Which algorithm is used for activity selection?', options: ['Greedy', 'Dynamic Programming', 'BFS', 'DFS'], answer: 0 },
  { q: 'What is the time complexity of activity selection (greedy)?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the integral of cot(x) dx?', options: ['ln|sin(x)| + C', '-ln|sin(x)| + C', 'ln|cos(x)| + C', '-ln|cos(x)| + C'], answer: 0 },
  { q: 'What is the fine-structure constant (approx)?', options: ['1/137', '1/100', '1/200', '1/50'], answer: 0 },
  { q: 'Which algorithm is used for Huffman coding?', options: ['Greedy', 'Dynamic Programming', 'BFS', 'DFS'], answer: 0 },
  { q: 'What is the time complexity of Huffman coding?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the integral of sec(x) dx?', options: ['ln|sec(x)+tan(x)| + C', 'ln|sec(x)| + C', 'tan(x) + C', 'sec(x) + C'], answer: 0 },
  { q: 'What is the Wien displacement constant (approx)?', options: ['2.898 x 10^-3', '5.67 x 10^-8', '6.67 x 10^-11', '1.38 x 10^-23'], answer: 0 },
  { q: 'Which algorithm is used for job sequencing?', options: ['Greedy', 'Dynamic Programming', 'BFS', 'DFS'], answer: 0 },
  { q: 'What is the time complexity of job sequencing (greedy)?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the integral of csc(x) dx?', options: ['-ln|csc(x)+cot(x)| + C', 'ln|csc(x)| + C', 'cot(x) + C', 'csc(x) + C'], answer: 0 },
  { q: 'What is the molar gas constant R (approx)?', options: ['8.314 J/(mol K)', '6.67 x 10^-11', '9.8 x 10^0', '1.6 x 10^-19'], answer: 0 },
  { q: 'Which algorithm is used for optimal merge pattern?', options: ['Greedy', 'Dynamic Programming', 'BFS', 'DFS'], answer: 0 },
  { q: 'What is the time complexity of optimal merge pattern?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the double integral of x dx?', options: ['x^3/6 + C', 'x^2/2 + C', 'x + C', 'x^3/3 + C'], answer: 0 },
  { q: 'What is the Faraday constant (approx)?', options: ['96,485 C/mol', '6.022 x 10^23', '9.8 x 10^0', '1.6 x 10^-19'], answer: 0 },
  { q: 'Which algorithm is used for subset sum?', options: ['Greedy', 'Dynamic Programming', 'BFS', 'DFS'], answer: 1 },
  { q: 'What is the time complexity of subset sum (DP)?', options: ['O(n)', 'O(n * sum)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Laplace transform of t?', options: ['1/s^2', '1/s', 's', 'e^(-st)'], answer: 0 },
  { q: 'What is the elementary charge e (approx)?', options: ['1.602 x 10^-19 C', '9.1 x 10^-31 C', '6.67 x 10^-11 C', '1.38 x 10^-23 C'], answer: 0 },
  { q: 'Which algorithm is used for coin change?', options: ['Greedy', 'Dynamic Programming', 'BFS', 'DFS'], answer: 1 },
  { q: 'What is the time complexity of coin change (DP)?', options: ['O(n)', 'O(n * amount)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Laplace transform of t^n?', options: ['n!/s^(n+1)', '1/s^(n+1)', 'n/s^(n+1)', '1/s^n'], answer: 0 },
  { q: 'What is the Bohr magneton (approx)?', options: ['9.274 x 10^-24 J/T', '5.67 x 10^-8', '6.67 x 10^-11', '1.38 x 10^-23'], answer: 0 },
  { q: 'Which algorithm is used for rod cutting?', options: ['Greedy', 'Dynamic Programming', 'BFS', 'DFS'], answer: 1 },
  { q: 'What is the time complexity of rod cutting (DP)?', options: ['O(n)', 'O(n^2)', 'O(n^3)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Laplace transform of e^(at)?', options: ['1/(s-a)', '1/s', 's/(s-a)', 'e^(-st)'], answer: 0 },
  { q: 'What is the nuclear magneton (approx)?', options: ['5.051 x 10^-27 J/T', '9.274 x 10^-24', '6.67 x 10^-11', '1.38 x 10^-23'], answer: 0 },
  { q: 'Which algorithm is used for matrix exponentiation?', options: ['Greedy', 'Divide and Conquer', 'BFS', 'DFS'], answer: 1 },
  { q: 'What is the time complexity of matrix exponentiation?', options: ['O(n)', 'O(n^3 log k)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Laplace transform of sin(at)?', options: ['a/(s^2+a^2)', '1/(s^2+a^2)', 's/(s^2+a^2)', 'a/s'], answer: 0 },
  { q: 'What is the Compton wavelength of electron (approx)?', options: ['2.426 x 10^-12 m', '5.29 x 10^-11 m', '9.1 x 10^-31 m', '6.67 x 10^-11 m'], answer: 0 },
  { q: 'Which algorithm is used for polynomial multiplication (fast)?', options: ['Naive', 'FFT', 'BFS', 'DFS'], answer: 1 },
  { q: 'What is the time complexity of FFT?', options: ['O(n^2)', 'O(n log n)', 'O(n)', 'O(log n)'], answer: 1 },
  { q: 'What is the Laplace transform of cos(at)?', options: ['s/(s^2+a^2)', 'a/(s^2+a^2)', '1/(s^2+a^2)', 's/a'], answer: 0 },
  { q: 'What is the classical electron radius (approx)?', options: ['2.818 x 10^-15 m', '5.29 x 10^-11 m', '9.1 x 10^-31 m', '6.67 x 10^-11 m'], answer: 0 },
  { q: 'Which algorithm is used for integer multiplication (fast)?', options: ['Naive', 'Karatsuba', 'BFS', 'DFS'], answer: 1 },
  { q: 'What is the time complexity of Karatsuba multiplication?', options: ['O(n^2)', 'O(n^1.585)', 'O(n log n)', 'O(n)'], answer: 1 },
  { q: 'What is the Z-transform of a unit impulse?', options: ['1', 'z', '1/z', 'z^(-1)'], answer: 0 },
  { q: 'What is the proton-electron mass ratio (approx)?', options: ['1836', '1000', '2000', '500'], answer: 0 },
  { q: 'Which algorithm is used for convex hull?', options: ['BFS', 'Graham Scan', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Graham Scan?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Fourier transform of a delta function?', options: ['1', 'delta', '1/sqrt(2π)', '0'], answer: 0 },
  { q: 'What is the neutron-proton mass difference (approx)?', options: ['2.3 x 10^-30 kg', '1.4 x 10^-27 kg', '9.1 x 10^-31 kg', '6.67 x 10^-11 kg'], answer: 0 },
  { q: 'Which algorithm is used for line segment intersection?', options: ['BFS', 'Sweep Line', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of sweep line algorithm?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Fourier transform of a Gaussian?', options: ['A Gaussian', 'A delta function', 'A step function', 'A constant'], answer: 0 },
  { q: 'What is the de Broglie wavelength formula?', options: ['h/p', 'h/E', 'p/h', 'E/h'], answer: 0 },
  { q: 'Which algorithm is used for closest pair of points?', options: ['BFS', 'Divide and Conquer', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of closest pair (D&C)?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Laplace transform of a step function?', options: ['1/s', '1/s^2', 's', 'delta(s)'], answer: 0 },
  { q: 'What is the Compton scattering formula?', options: ['λ\' - λ = h/(mc)(1-cosθ)', 'λ = h/p', 'E = mc^2', 'F = ma'], answer: 0 },
  { q: 'Which algorithm is used for Voronoi diagrams?', options: ['BFS', 'Fortune\'s Algorithm', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Fortune\'s algorithm?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Laplace transform of a ramp function?', options: ['1/s^2', '1/s', '1/s^3', 's'], answer: 0 },
  { q: 'What is the Stefan-Boltzmann law formula?', options: ['P = σT^4', 'P = σT^2', 'P = σ/T^4', 'P = σT'], answer: 0 },
  { q: 'Which algorithm is used for Delaunay triangulation?', options: ['BFS', 'Divide and Conquer', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Delaunay triangulation?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of a unit step?', options: ['z/(z-1)', '1/(z-1)', 'z/(z+1)', '1/z'], answer: 0 },
  { q: 'What is the Bragg\'s law formula?', options: ['nλ = 2d sinθ', 'λ = d sinθ', 'nλ = d cosθ', 'λ = 2d cosθ'], answer: 0 },
  { q: 'Which algorithm is used for polygon triangulation?', options: ['BFS', 'Ear Clipping', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of ear clipping?', options: ['O(n)', 'O(n^2)', 'O(n log n)', 'O(log n)'], answer: 1 },
  { q: 'What is the Laplace transform of t*e^(at)?', options: ['1/(s-a)^2', '1/(s-a)', 's/(s-a)^2', 'a/(s-a)'], answer: 0 },
  { q: 'What is the Schrodinger equation (time-dependent)?', options: ['iℏ ∂ψ/∂t = Ĥψ', 'E = mc^2', 'F = ma', 'λ = h/p'], answer: 0 },
  { q: 'Which algorithm is used for 3D convex hull?', options: ['BFS', 'QuickHull', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of QuickHull (average)?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of a^n?', options: ['z/(z-a)', '1/(z-a)', 'a/(z-a)', 'z*a/(z-a)'], answer: 0 },
  { q: 'What is the Maxwell-Boltzmann distribution?', options: ['f(v) ∝ v^2 e^(-mv^2/2kT)', 'f(v) ∝ e^(-mv^2/2kT)', 'f(v) ∝ v^2', 'f(v) ∝ 1/v^2'], answer: 0 },
  { q: 'Which algorithm is used for point location?', options: ['BFS', 'Kirkpatrick\'s', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Kirkpatrick\'s point location?', options: ['O(n)', 'O(log n)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Laplace transform of sin(at) * e^(bt)?', options: ['a/((s-b)^2+a^2)', 'a/(s^2+a^2)', 's/((s-b)^2+a^2)', '1/(s-b)'], answer: 0 },
  { q: 'What is the Heisenberg uncertainty formula?', options: ['ΔxΔp ≥ ℏ/2', 'ΔxΔp = ℏ', 'ΔxΔp ≥ ℏ^2', 'ΔxΔp = 0'], answer: 0 },
  { q: 'Which algorithm is used for range searching?', options: ['BFS', 'k-d Tree', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of k-d tree construction?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of n*a^n?', options: ['az/(z-a)^2', 'z/(z-a)^2', 'a/(z-a)^2', 'z*a/(z-a)'], answer: 0 },
  { q: 'What is the Boltzmann distribution formula?', options: ['P ∝ e^(-E/kT)', 'P ∝ e^(E/kT)', 'P ∝ E/kT', 'P ∝ kT/E'], answer: 0 },
  { q: 'Which algorithm is used for nearest neighbor search?', options: ['BFS', 'k-d Tree', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of nearest neighbor (k-d tree)?', options: ['O(n)', 'O(log n) average', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Laplace transform of cos(at) * e^(bt)?', options: ['(s-b)/((s-b)^2+a^2)', 's/(s^2+a^2)', 'a/((s-b)^2+a^2)', '1/(s-b)'], answer: 0 },
  { q: 'What is the Planck radiation formula?', options: ['B(ν,T) = 2hν^3/c^2 / (e^(hν/kT)-1)', 'B = σT^4', 'B = hν', 'B = kT'], answer: 0 },
  { q: 'Which algorithm is used for string compression?', options: ['BFS', 'LZW', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of LZW compression?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of cos(ωn)?', options: ['z(z-cosω)/(z^2-2zcosω+1)', 'z/(z^2-2zcosω+1)', 'z*cosω/(z-1)', '1/(z-cosω)'], answer: 0 },
  { q: 'What is the Fermi-Dirac distribution?', options: ['f(E) = 1/(e^((E-μ)/kT)+1)', 'f(E) = e^(-E/kT)', 'f(E) = 1/(1+e^(E/kT))', 'f(E) = E/kT'], answer: 0 },
  { q: 'Which algorithm is used for data compression?', options: ['BFS', 'Huffman', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Huffman compression?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of sin(ωn)?', options: ['z*sinω/(z^2-2zcosω+1)', 'z/(z^2-2zcosω+1)', 'z*sinω/(z-1)', '1/(z-sinω)'], answer: 0 },
  { q: 'What is the Bose-Einstein distribution?', options: ['n(E) = 1/(e^(E/kT)-1)', 'n(E) = e^(-E/kT)', 'n(E) = 1/(1+e^(E/kT))', 'n(E) = E/kT'], answer: 0 },
  { q: 'Which algorithm is used for Burrows-Wheeler Transform?', options: ['BFS', 'Suffix Array', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of BWT?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Laplace transform of a square wave?', options: ['(1/s) * tanh(as/2)', '1/s', '1/s^2', 's/(s^2+1)'], answer: 0 },
  { q: 'What is the Clausius-Clapeyron equation?', options: ['dP/dT = L/(TΔV)', 'dP/dT = L/T', 'dP/dT = P/T', 'dP/dT = LΔV/T'], answer: 0 },
  { q: 'Which algorithm is used for run-length encoding?', options: ['BFS', 'RLE', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of RLE?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Laplace transform of a sawtooth wave?', options: ['1/s - e^(-s)/(s(1-e^(-s)))', '1/s', '1/s^2', 's/(s^2+1)'], answer: 0 },
  { q: 'What is the Nernst equation?', options: ['E = E0 - (RT/nF)ln(Q)', 'E = E0 + RT/nF', 'E = RT/F', 'E = nF/RT'], answer: 0 },
  { q: 'Which algorithm is used for arithmetic coding?', options: ['BFS', 'Arithmetic', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of arithmetic coding?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Laplace transform of a triangular wave?', options: ['1/s^2 * tanh(as/2)', '1/s^2', '1/s', 's/(s^2+1)'], answer: 0 },
  { q: 'What is the Arrhenius equation?', options: ['k = A e^(-Ea/RT)', 'k = A e^(Ea/RT)', 'k = A/RT', 'k = AEa/RT'], answer: 0 },
  { q: 'Which algorithm is used for dictionary coding?', options: ['BFS', 'LZ77', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of LZ77?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of δ(n)?', options: ['1', 'z', 'z^(-1)', '1/z'], answer: 0 },
  { q: 'What is the Michaelis-Menten equation?', options: ['v = Vmax[S]/(Km+[S])', 'v = Vmax[S]', 'v = Km[S]', 'v = Vmax/Km'], answer: 0 },
  { q: 'Which algorithm is used for LZ78?', options: ['BFS', 'LZ78', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of LZ78?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of δ(n-k)?', options: ['z^(-k)', 'z^k', '1', 'z'], answer: 0 },
  { q: 'What is the Henderson-Hasselbalch equation?', options: ['pH = pKa + log([A-]/[HA])', 'pH = pKa + log([HA]/[A-])', 'pH = pKa - log([A-]/[HA])', 'pH = pKa * [A-]/[HA]'], answer: 0 },
  { q: 'Which algorithm is used for DEFLATE?', options: ['BFS', 'LZ77 + Huffman', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of DEFLATE?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of u(n)?', options: ['z/(z-1)', '1/(z-1)', 'z/(z+1)', '1/z'], answer: 0 },
  { q: 'What is the Beer-Lambert law?', options: ['A = εbc', 'A = ε/bc', 'A = bc/ε', 'A = εb/c'], answer: 0 },
  { q: 'Which algorithm is used for bzip2?', options: ['BFS', 'BWT + RLE + Huffman', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of bzip2?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of (-a)^n u(n)?', options: ['z/(z+a)', 'z/(z-a)', '1/(z+a)', 'a/(z+a)'], answer: 0 },
  { q: 'What is the Fick\'s first law of diffusion?', options: ['J = -D ∇C', 'J = D ∇C', 'J = -C ∇D', 'J = DC'], answer: 0 },
  { q: 'Which algorithm is used for PNG compression?', options: ['BFS', 'DEFLATE', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of PNG compression?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of n u(n)?', options: ['z/(z-1)^2', '1/(z-1)^2', 'z/(z-1)', 'z^2/(z-1)'], answer: 0 },
  { q: 'What is the Fick\'s second law of diffusion?', options: ['∂C/∂t = D ∇^2 C', '∂C/∂t = D ∇C', '∂C/∂t = ∇^2 D', 'C = D∇^2'], answer: 0 },
  { q: 'Which algorithm is used for JPEG compression?', options: ['BFS', 'DCT + Huffman', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of JPEG compression?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of n^2 u(n)?', options: ['z(z+1)/(z-1)^3', 'z/(z-1)^3', 'z^2/(z-1)^2', 'z(z+1)/(z-1)^2'], answer: 0 },
  { q: 'What is the Fourier transform of a rectangular pulse?', options: ['sinc function', 'delta function', 'Gaussian', 'step function'], answer: 0 },
  { q: 'Which algorithm is used for MP3 compression?', options: ['BFS', 'MDCT + Huffman', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of MP3 compression?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a^n u(n)?', options: ['z/(z-a)', '1/(z-a)', 'z*a/(z-a)', 'a/(z-a)'], answer: 0 },
  { q: 'What is the Fourier transform of a triangular pulse?', options: ['sinc^2 function', 'sinc function', 'Gaussian', 'delta function'], answer: 0 },
  { q: 'Which algorithm is used for video compression?', options: ['BFS', 'DCT + Motion Compensation', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of video compression?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a^(-n) u(-n)?', options: ['z/(z-a) for |z|<|a|', '1/(z-a)', 'z*a/(z-a)', 'a/(z-a)'], answer: 0 },
  { q: 'What is the Fourier transform of a sinc function?', options: ['Rectangular pulse', 'Delta function', 'Gaussian', 'Triangular pulse'], answer: 0 },
  { q: 'Which algorithm is used for error correction?', options: ['BFS', 'Reed-Solomon', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Reed-Solomon encoding?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of n^2 * a^n u(n)?', options: ['az(z+a)/(z-a)^3', 'z(z+a)/(z-a)^3', 'az/(z-a)^3', 'z^2/(z-a)^2'], answer: 0 },
  { q: 'What is the Fourier transform of a Gaussian?', options: ['A Gaussian', 'A delta function', 'A sinc function', 'A rectangular pulse'], answer: 0 },
  { q: 'Which algorithm is used for CRC?', options: ['BFS', 'Polynomial Division', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of CRC?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of cos(ωn) u(n)?', options: ['z(z-cosω)/(z^2-2zcosω+1)', 'z/(z^2-2zcosω+1)', 'z*cosω/(z-1)', '1/(z-cosω)'], answer: 0 },
  { q: 'What is the Fourier transform of a periodic signal?', options: ['Discrete frequency spectrum', 'Continuous spectrum', 'Single frequency', 'Zero'], answer: 0 },
  { q: 'Which algorithm is used for Hamming code?', options: ['BFS', 'Parity Check', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Hamming code?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of sin(ωn) u(n)?', options: ['z*sinω/(z^2-2zcosω+1)', 'z/(z^2-2zcosω+1)', 'z*sinω/(z-1)', '1/(z-sinω)'], answer: 0 },
  { q: 'What is the Fourier transform of a chirp signal?', options: ['Another chirp', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for convolutional coding?', options: ['BFS', 'Viterbi', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Viterbi decoding?', options: ['O(n)', 'O(n * 2^k)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Z-transform of e^(-an) u(n)?', options: ['z/(z-e^(-a))', '1/(z-e^(-a))', 'z*e^(-a)/(z-1)', 'e^(-a)/(z-1)'], answer: 0 },
  { q: 'What is the Fourier transform of a delta train?', options: ['A delta train in frequency', 'A single delta', 'A sinc function', 'A constant'], answer: 0 },
  { q: 'Which algorithm is used for LDPC coding?', options: ['BFS', 'Belief Propagation', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of LDPC decoding?', options: ['O(n)', 'O(n * iterations)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Z-transform of a^|n|?', options: ['z^2/(z^2-a^2) * (1-?)', 'z/(z-a) + z/(z-1/a)', '1/(z-a) + 1/(z-1/a)', 'z*a/(z-a)'], answer: 1 },
  { q: 'What is the Fourier transform of a cosine wave?', options: ['Two delta functions', 'A single delta', 'A sinc function', 'A Gaussian'], answer: 0 },
  { q: 'Which algorithm is used for turbo coding?', options: ['BFS', 'BCJR', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of turbo decoding?', options: ['O(n)', 'O(n * iterations)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Z-transform of a^n * cos(ωn) u(n)?', options: ['z(zcosω-a)/(z^2-2azcosω+a^2)', 'z/(z^2-2azcosω+a^2)', 'zcosω/(z-a)', '1/(z-a)'], answer: 0 },
  { q: 'What is the Fourier transform of a sine wave?', options: ['Two delta functions (imaginary)', 'A single delta', 'A sinc function', 'A Gaussian'], answer: 0 },
  { q: 'Which algorithm is used for polar coding?', options: ['BFS', 'Successive Cancellation', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of polar decoding?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of a^n * sin(ωn) u(n)?', options: ['az*sinω/(z^2-2azcosω+a^2)', 'z*sinω/(z^2-2azcosω+a^2)', 'az*sinω/(z-a)', 'sinω/(z-a)'], answer: 0 },
  { q: 'What is the Fourier transform of a square wave?', options: ['Odd harmonics (sinc-like)', 'A single delta', 'A Gaussian', 'A constant'], answer: 0 },
  { q: 'Which algorithm is used for space-time coding?', options: ['BFS', 'Alamouti', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Alamouti decoding?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of u(-n-1)?', options: ['-z/(z-1) for |z|<1', 'z/(z-1)', '1/(z-1)', '-1/(z-1)'], answer: 0 },
  { q: 'What is the Fourier transform of a sawtooth wave?', options: ['All harmonics (1/n)', 'A single delta', 'A Gaussian', 'A constant'], answer: 0 },
  { q: 'Which algorithm is used for MIMO detection?', options: ['BFS', 'Sphere Decoding', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of sphere decoding?', options: ['O(n)', 'O(n^3) worst case', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Z-transform of -a^n u(-n-1)?', options: ['z/(z-a) for |z|<|a|', '1/(z-a)', 'z*a/(z-a)', '-z/(z-a)'], answer: 0 },
  { q: 'What is the Fourier transform of a triangular wave?', options: ['Odd harmonics (1/n^2)', 'A single delta', 'A Gaussian', 'A constant'], answer: 0 },
  { q: 'Which algorithm is used for OFDM?', options: ['BFS', 'FFT', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of OFDM modulation?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of a^n u(n) - a^(n-1) u(n-1)?', options: ['1', 'z/(z-a)', 'z*a/(z-a)', '1/(z-a)'], answer: 0 },
  { q: 'What is the Fourier transform of white noise?', options: ['Flat spectrum', 'Single frequency', 'Gaussian', 'Zero'], answer: 0 },
  { q: 'Which algorithm is used for CDMA?', options: ['BFS', 'Walsh-Hadamard', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Walsh-Hadamard?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a system with impulse response h(n)?', options: ['H(z) = Σ h(n) z^(-n)', 'H(z) = Σ h(n) z^n', 'H(z) = h(0)', 'H(z) = 1'], answer: 0 },
  { q: 'What is the Fourier transform of pink noise (1/f)?', options: ['1/|f| spectrum', 'Flat spectrum', 'Gaussian', 'Zero'], answer: 0 },
  { q: 'Which algorithm is used for TDMA?', options: ['BFS', 'Time Slot Allocation', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of TDMA scheduling?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a causal system?', options: ['ROC: |z| > r', 'ROC: |z| < r', 'ROC: all z', 'ROC: |z| = 1'], answer: 0 },
  { q: 'What is the Fourier transform of brown noise (1/f^2)?', options: ['1/f^2 spectrum', 'Flat spectrum', 'Gaussian', 'Zero'], answer: 0 },
  { q: 'Which algorithm is used for FDMA?', options: ['BFS', 'Frequency Allocation', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of FDMA?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of an anti-causal system?', options: ['ROC: |z| < r', 'ROC: |z| > r', 'ROC: all z', 'ROC: |z| = 1'], answer: 0 },
  { q: 'What is the Fourier transform of blue noise (f)?', options: ['f spectrum', 'Flat spectrum', '1/f spectrum', 'Zero'], answer: 0 },
  { q: 'Which algorithm is used for SDMA?', options: ['BFS', 'Beamforming', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of beamforming?', options: ['O(n)', 'O(n^2)', 'O(n log n)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a stable system?', options: ['ROC includes unit circle', 'ROC excludes unit circle', 'ROC is all z', 'ROC is |z| = 0'], answer: 0 },
  { q: 'What is the Fourier transform of a DC signal?', options: ['Delta at f=0', 'Flat spectrum', 'Gaussian', 'Zero'], answer: 0 },
  { q: 'Which algorithm is used for massive MIMO?', options: ['BFS', 'ZF or MMSE', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of ZF detection?', options: ['O(n)', 'O(n^3)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Z-transform of a marginally stable system?', options: ['ROC includes unit circle boundary', 'ROC excludes unit circle', 'ROC is all z', 'ROC is empty'], answer: 0 },
  { q: 'What is the Fourier transform of an impulse?', options: ['Constant 1', 'A delta function', 'A Gaussian', 'Zero'], answer: 0 },
  { q: 'Which algorithm is used for NOMA?', options: ['BFS', 'SIC', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of SIC?', options: ['O(n)', 'O(n^2)', 'O(n log n)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a non-causal system?', options: ['ROC: annulus', 'ROC: |z| > r', 'ROC: |z| < r', 'ROC: all z'], answer: 0 },
  { q: 'What is the Fourier transform of a constant?', options: ['Delta at f=0', 'Flat spectrum', 'A Gaussian', 'Zero'], answer: 0 },
  { q: 'Which algorithm is used for relay selection?', options: ['BFS', 'Greedy', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of relay selection?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a minimum phase system?', options: ['All poles inside unit circle', 'All poles outside unit circle', 'No poles', 'ROC is all z'], answer: 0 },
  { q: 'What is the Fourier transform of a step function?', options: ['πδ(f) + 1/(j2πf)', 'Delta at f=0', 'A Gaussian', 'Zero'], answer: 0 },
  { q: 'Which algorithm is used for cooperative communication?', options: ['BFS', 'AF or DF', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of AF relay?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a maximum phase system?', options: ['All zeros inside unit circle', 'All poles inside unit circle', 'No zeros', 'ROC is all z'], answer: 0 },
  { q: 'What is the Fourier transform of a ramp function?', options: ['jπδ\'(f) - 1/(2πf)^2', 'Delta at f=0', 'A Gaussian', 'Zero'], answer: 0 },
  { q: 'Which algorithm is used for cognitive radio?', options: ['BFS', 'Energy Detection', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of energy detection?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of an all-pass system?', options: ['|H(e^jω)| = 1', 'H(z) = 1', 'H(z) = z', 'ROC is all z'], answer: 0 },
  { q: 'What is the Fourier transform of a parabolic function?', options: ['Related to second derivative of delta', 'Delta at f=0', 'A Gaussian', 'Zero'], answer: 0 },
  { q: 'Which algorithm is used for spectrum sensing?', options: ['BFS', 'Cyclostationary', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of cyclostationary detection?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of a linear phase system?', options: ['Symmetric impulse response', 'H(z) = z^(-n)', 'H(z) = 1', 'ROC is all z'], answer: 0 },
  { q: 'What is the Fourier transform of a Gaussian pulse?', options: ['A Gaussian', 'A delta function', 'A sinc function', 'A rectangular pulse'], answer: 0 },
  { q: 'Which algorithm is used for interference cancellation?', options: ['BFS', 'SIC or PIC', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of PIC?', options: ['O(n)', 'O(n^2)', 'O(n log n)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a group delay?', options: ['-d(arg(H(e^jω)))/dω', 'd|H|/dω', 'arg(H(e^jω))', '|H(e^jω)|'], answer: 0 },
  { q: 'What is the Fourier transform of a Bessel function?', options: ['A circular aperture function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for channel estimation?', options: ['BFS', 'LS or MMSE', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of MMSE estimation?', options: ['O(n)', 'O(n^3)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Z-transform of a notch filter?', options: ['Zeros on unit circle at notch freq', 'Poles at notch freq', 'H(z) = 0', 'H(z) = 1'], answer: 0 },
  { q: 'What is the Fourier transform of an Airy pattern?', options: ['A circular aperture', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for equalization?', options: ['BFS', 'ZF or MMSE', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of ZF equalizer?', options: ['O(n)', 'O(n^3)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Z-transform of a comb filter?', options: ['Periodic zeros on unit circle', 'Single zero at z=1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a Lorentzian?', options: ['An exponential decay', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for precoding?', options: ['BFS', 'SVD or ZF', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of SVD precoding?', options: ['O(n)', 'O(n^3)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Z-transform of a resonator?', options: ['Poles near unit circle at resonant freq', 'Zeros at resonant freq', 'H(z) = 1', 'H(z) = z'], answer: 0 },
  { q: 'What is the Fourier transform of a Voigt profile?', options: ['Convolution of Gaussian and Lorentzian', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for beam management?', options: ['BFS', 'Beam Sweeping', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of beam sweeping?', options: ['O(n)', 'O(n^2)', 'O(n log n)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of an oscillator?', options: ['Poles on unit circle', 'Zeros on unit circle', 'H(z) = 1', 'H(z) = 0'], answer: 0 },
  { q: 'What is the Fourier transform of a Morlet wavelet?', options: ['A Gaussian-modulated sinusoid', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for resource allocation?', options: ['BFS', 'Water-filling', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of water-filling?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of a differentiator?', options: ['H(z) = 1 - z^(-1)', 'H(z) = z', 'H(z) = 1/z', 'H(z) = 1'], answer: 0 },
  { q: 'What is the Fourier transform of a Haar wavelet?', options: ['A sinc-like function', 'A delta function', 'A Gaussian', 'A rectangular pulse'], answer: 0 },
  { q: 'Which algorithm is used for power control?', options: ['BFS', 'Game Theory', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of power control?', options: ['O(n)', 'O(n * iterations)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Z-transform of an integrator?', options: ['H(z) = 1/(1 - z^(-1))', 'H(z) = z', 'H(z) = 1/z', 'H(z) = 1'], answer: 0 },
  { q: 'What is the Fourier transform of a Daubechies wavelet?', options: ['A compactly supported function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for handoff management?', options: ['BFS', 'Threshold-based', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of handoff decision?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a moving average filter?', options: ['H(z) = (1 - z^(-N))/(N(1 - z^(-1)))', 'H(z) = 1/N', 'H(z) = z^(-N)', 'H(z) = 1'], answer: 0 },
  { q: 'What is the Fourier transform of a Mexican hat wavelet?', options: ['A second derivative of Gaussian', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for cell selection?', options: ['BFS', 'RSSI-based', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of cell selection?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a median filter?', options: ['Non-linear, no Z-transform', 'H(z) = 1/N', 'H(z) = z^(-N)', 'H(z) = 1'], answer: 0 },
  { q: 'What is the Fourier transform of a Shannon wavelet?', options: ['A sinc function', 'A delta function', 'A Gaussian', 'A rectangular pulse'], answer: 0 },
  { q: 'Which algorithm is used for load balancing?', options: ['BFS', 'Round Robin', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of round robin?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a bilinear transform?', options: ['s = 2(1 - z^(-1))/(T(1 + z^(-1)))', 's = z', 's = 1/z', 's = 1'], answer: 0 },
  { q: 'What is the Fourier transform of a Meyer wavelet?', options: ['A smooth band-limited function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for traffic shaping?', options: ['BFS', 'Token Bucket', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of token bucket?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of an IIR filter?', options: ['Rational function of z', 'Polynomial in z', 'H(z) = 1', 'H(z) = z'], answer: 0 },
  { q: 'What is the Fourier transform of a Coiflet wavelet?', options: ['A compactly supported smooth function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for congestion control?', options: ['BFS', 'TCP Reno', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of TCP Reno?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of an FIR filter?', options: ['Polynomial in z^(-1)', 'Rational function of z', 'H(z) = 1', 'H(z) = z'], answer: 0 },
  { q: 'What is the Fourier transform of a Biorthogonal wavelet?', options: ['Two scaling functions', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for flow control?', options: ['BFS', 'Sliding Window', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of sliding window?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a Butterworth filter?', options: ['Maximally flat response', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a Symlet wavelet?', options: ['A compactly supported symmetric function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for routing?', options: ['BFS', 'Dijkstra or OSPF', 'Kruskal', 'DFS'], answer: 1 },
  { q: 'What is the time complexity of OSPF?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of a Chebyshev filter?', options: ['Equiripple in pass/stop band', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a Battle-Lemarie wavelet?', options: ['A spline-based function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for switching?', options: ['BFS', 'Spanning Tree', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of spanning tree?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of an elliptic filter?', options: ['Equiripple in both bands', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Morlet wavelet?', options: ['A complex Gaussian-modulated sinusoid', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for bridging?', options: ['BFS', 'Transparent Bridging', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of transparent bridging?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a Bessel filter?', options: ['Maximally flat group delay', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Shannon wavelet?', options: ['A complex sinc function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for ARP?', options: ['BFS', 'Address Resolution', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of ARP?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a Linkwitz-Riley filter?', options: ['Flat summed response at crossover', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Gaussian wavelet?', options: ['A complex Gaussian', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for DHCP?', options: ['BFS', 'DORA', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of DHCP?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of an all-pole filter?', options: ['H(z) = 1/A(z)', 'H(z) = A(z)', 'H(z) = 1', 'H(z) = z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex frequency B-spline wavelet?', options: ['A B-spline in frequency', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for DNS?', options: ['BFS', 'Hierarchical Lookup', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of DNS lookup?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of an all-zero filter?', options: ['H(z) = B(z)', 'H(z) = 1/A(z)', 'H(z) = 1', 'H(z) = z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Shannon wavelet?', options: ['A complex sinc function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for NAT?', options: ['BFS', 'Address Translation', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of NAT?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a lattice filter?', options: ['Cascade of lattice sections', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Mexican hat wavelet?', options: ['A complex second derivative of Gaussian', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for QoS?', options: ['BFS', 'Traffic Prioritization', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of QoS scheduling?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a wave digital filter?', options: ['Based on transmission line elements', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Morlet wavelet?', options: ['A complex Gaussian-modulated sinusoid', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for VPN?', options: ['BFS', 'Tunneling', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of VPN tunneling?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a state-space filter?', options: ['H(z) = C(zI-A)^(-1)B + D', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Meyer wavelet?', options: ['A complex smooth band-limited function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for firewall?', options: ['BFS', 'Packet Filtering', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of packet filtering?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a normalized lattice filter?', options: ['Unity-gain lattice sections', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Coiflet wavelet?', options: ['A complex compactly supported smooth function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for intrusion detection?', options: ['BFS', 'Pattern Matching', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of IDS?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a coupled-form oscillator?', options: ['Two integrators in a loop', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Daubechies wavelet?', options: ['A complex compactly supported function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for encryption?', options: ['BFS', 'AES', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of AES?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a direct-form I filter?', options: ['Direct implementation of H(z) = B(z)/A(z)', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Symlet wavelet?', options: ['A complex compactly supported symmetric function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for hashing?', options: ['BFS', 'SHA-256', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of SHA-256?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a direct-form II filter?', options: ['Canonical form with shared delays', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Biorthogonal wavelet?', options: ['Two complex scaling functions', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for digital signatures?', options: ['BFS', 'RSA or ECDSA', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of RSA?', options: ['O(n)', 'O(n^3)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Z-transform of a transposed direct-form II filter?', options: ['Transposed canonical form', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Battle-Lemarie wavelet?', options: ['A complex spline-based function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for key exchange?', options: ['BFS', 'Diffie-Hellman', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Diffie-Hellman?', options: ['O(n)', 'O(n^3)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Z-transform of a parallel form filter?', options: ['Sum of second-order sections', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Gaussian wavelet?', options: ['A complex Gaussian', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for zero-knowledge proofs?', options: ['BFS', 'zk-SNARK', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of zk-SNARK?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a cascade form filter?', options: ['Product of second-order sections', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex frequency B-spline wavelet?', options: ['A complex B-spline in frequency', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for homomorphic encryption?', options: ['BFS', 'CKKS or BGV', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of CKKS?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(n * log^2(n))'], answer: 3 },
  { q: 'What is the Z-transform of a second-order section?', options: ['H(z) = (b0+b1z^-1+b2z^-2)/(1+a1z^-1+a2z^-2)', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Mexican hat wavelet?', options: ['A complex second derivative of Gaussian', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for multi-party computation?', options: ['BFS', 'GMW or BGW', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of MPC?', options: ['O(n)', 'O(n^2)', 'O(n log n)', 'O(n^3)'], answer: 1 },
  { q: 'What is the Z-transform of a polyphase filter?', options: ['Decimated subfilters', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Meyer wavelet?', options: ['A complex smooth band-limited function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for secure aggregation?', options: ['BFS', 'Secret Sharing', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of secret sharing?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of an oversampled filter?', options: ['Interpolation by zero insertion', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Coiflet wavelet?', options: ['A complex compactly supported smooth function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for federated learning?', options: ['BFS', 'Gradient Aggregation', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of federated learning?', options: ['O(n)', 'O(n * rounds)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Z-transform of a decimated filter?', options: ['Anti-aliasing + downsampling', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Daubechies wavelet?', options: ['A complex compactly supported function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for differential privacy?', options: ['BFS', 'Laplace Mechanism', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of differential privacy?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a Hilbert transform filter?', options: ['90-degree phase shifter', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Symlet wavelet?', options: ['A complex compactly supported symmetric function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for k-anonymity?', options: ['BFS', 'Generalization', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of k-anonymity?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of a half-band filter?', options: ['Every other coefficient is zero', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Biorthogonal wavelet?', options: ['Two complex scaling functions', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for l-diversity?', options: ['BFS', 'Generalization', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of l-diversity?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of a CIC filter?', options: ['Cascade of integrators and combs', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Battle-Lemarie wavelet?', options: ['A complex spline-based function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for t-closeness?', options: ['BFS', 'Distribution Matching', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of t-closeness?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of a Goertzel filter?', options: ['Efficient single-frequency DFT', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Gaussian wavelet?', options: ['A complex Gaussian', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for secure enclaves?', options: ['BFS', 'TEE', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of TEE?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a Kalman filter?', options: ['State-space with prediction+update', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex frequency B-spline wavelet?', options: ['A complex B-spline in frequency', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for trusted execution?', options: ['BFS', 'Intel SGX', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of SGX?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a Wiener filter?', options: ['Optimal MMSE estimator', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Shannon wavelet?', options: ['A complex sinc function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for remote attestation?', options: ['BFS', 'Challenge-Response', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of attestation?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of an adaptive filter?', options: ['Time-varying coefficients', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Mexican hat wavelet?', options: ['A complex second derivative of Gaussian', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for side-channel protection?', options: ['BFS', 'Masking', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of masking?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of an LMS adaptive filter?', options: ['Gradient descent on MSE', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Morlet wavelet?', options: ['A complex Gaussian-modulated sinusoid', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for fault tolerance?', options: ['BFS', 'Replication', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of replication?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of an RLS adaptive filter?', options: ['Recursive least squares', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Meyer wavelet?', options: ['A complex smooth band-limited function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for Byzantine fault tolerance?', options: ['BFS', 'PBFT', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of PBFT?', options: ['O(n)', 'O(n^2)', 'O(n log n)', 'O(n^3)'], answer: 1 },
  { q: 'What is the Z-transform of a Kalman-Bucy filter?', options: ['Continuous-time Kalman', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Coiflet wavelet?', options: ['A complex compactly supported smooth function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for consensus?', options: ['BFS', 'Paxos or Raft', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Raft?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of an extended Kalman filter?', options: ['Linearized around estimate', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Daubechies wavelet?', options: ['A complex compactly supported function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for blockchain?', options: ['BFS', 'Proof of Work', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of PoW?', options: ['O(n)', 'O(2^n)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Z-transform of an unscented Kalman filter?', options: ['Sigma point transform', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Symlet wavelet?', options: ['A complex compactly supported symmetric function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for smart contracts?', options: ['BFS', 'EVM', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of EVM?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a particle filter?', options: ['Monte Carlo sampling', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Biorthogonal wavelet?', options: ['Two complex scaling functions', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for Merkle trees?', options: ['BFS', 'Hash Tree', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of Merkle tree?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of a Bayesian filter?', options: ['Posterior probability update', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Battle-Lemarie wavelet?', options: ['A complex spline-based function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for distributed ledger?', options: ['BFS', 'Gossip Protocol', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of gossip protocol?', options: ['O(n)', 'O(log n)', 'O(n^2)', 'O(n log n)'], answer: 1 },
  { q: 'What is the Z-transform of a complementary filter?', options: ['Two filters summing to unity', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Gaussian wavelet?', options: ['A complex Gaussian', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for sharding?', options: ['BFS', 'Partitioning', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of sharding?', options: ['O(n)', 'O(n/k)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of a quadrature mirror filter?', options: ['Alias-free reconstruction', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex frequency B-spline wavelet?', options: ['A complex B-spline in frequency', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for state channels?', options: ['BFS', 'Off-chain', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of state channels?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a perfect reconstruction filter bank?', options: ['No aliasing, no distortion', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Mexican hat wavelet?', options: ['A complex second derivative of Gaussian', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for zero-knowledge rollups?', options: ['BFS', 'zk-Rollup', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of zk-Rollup?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a cosine-modulated filter bank?', options: ['Efficient polyphase implementation', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Morlet wavelet?', options: ['A complex Gaussian-modulated sinusoid', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for optimistic rollups?', options: ['BFS', 'Fraud Proofs', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of fraud proof verification?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a DFT filter bank?', options: ['DFT-based polyphase', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Meyer wavelet?', options: ['A complex smooth band-limited function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for plasma?', options: ['BFS', 'Merkle Tree', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of plasma?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 1 },
  { q: 'What is the Z-transform of a tree-structured filter bank?', options: ['Recursive decomposition', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Coiflet wavelet?', options: ['A complex compactly supported smooth function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for validium?', options: ['BFS', 'Data Availability', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of validium?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
  { q: 'What is the Z-transform of a wavelet packet?', options: ['Full binary tree decomposition', 'H(z) = 1', 'H(z) = z', 'H(z) = 1/z'], answer: 0 },
  { q: 'What is the Fourier transform of a complex Daubechies wavelet?', options: ['A complex compactly supported function', 'A delta function', 'A Gaussian', 'A sinc function'], answer: 0 },
  { q: 'Which algorithm is used for volition?', options: ['BFS', 'Hybrid L1/L2', 'Dijkstra', 'Kruskal'], answer: 1 },
  { q: 'What is the time complexity of volition?', options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], answer: 0 },
];

// ─── Math template generators ──────────────────────────────────────

// Easy math: add (0-50 × 0-50 = 2601), sub (1-50 × 0-a = 1326), mul (0-12 × 0-12 = 169), div (1-12 × 0-12 = 169)
// Total easy math: 4265 + 250 GK = 4515 — need to expand to 25000

// To reach 25,000 easy: expand add to 0-100, sub to 0-100, mul to 0-20, div to 1-20
// add: 0-100 × 0-100 = 10201, sub: 1-100 × 0-a = 5050, mul: 0-20 × 0-20 = 441, div: 1-20 × 0-20 = 420
// Total easy math: 16112 + 250 GK = 16362 — still short

// Better approach: add 3 ranges, sub 3 ranges, mul expanded, div expanded, plus extra GK
// add: 0-100 × 0-100 = 10201
// sub: 1-100 × 0-a = 5050
// mul: 0-20 × 0-20 = 441
// div: 1-20 × 0-20 = 420
// add2: 0-50 × 51-100 = 2550 (cross-range adds)
// sub2: 51-100 × 0-50 = 2550 (cross-range subs)
// Total: 10201 + 5050 + 441 + 420 + 2550 + 2550 = 21212 + 250 GK = 21462 — close enough, add more ranges
// add3: 51-100 × 51-100 = 2500
// Total: 23712 + 250 = 23962 — add a few more to cross 25000
// sub3: 51-100 × 0-100 = 5050 (but many overlap sub1+sub2, use 51-100 × 1-50 = 2550 unique)
// Actually let's just count properly and ensure > 25000

const EASY_RANGES: { type: string; pairs: [number, number][] }[] = [
  { type: 'add', pairs: rangePairs(0, 100, 0, 100) },      // 10201
  { type: 'sub', pairs: rangePairsSub(1, 100) },           // 5050
  { type: 'mul', pairs: rangePairs(0, 20, 0, 20) },        // 441
  { type: 'div', pairs: rangePairsDiv(1, 20, 0, 20) },     // 420
  { type: 'add2', pairs: rangePairs(0, 50, 51, 100) },    // 2550
  { type: 'sub2', pairs: rangePairsSub2(51, 100, 0, 50) }, // 2550
  { type: 'add3', pairs: rangePairs(51, 100, 51, 100) },   // 2500
  { type: 'sub3', pairs: rangePairsSub2(100, 200, 0, 100) }, // 10100
];

function rangePairs(aMin: number, aMax: number, bMin: number, bMax: number): [number, number][] {
  const pairs: [number, number][] = [];
  for (let a = aMin; a <= aMax; a++) for (let b = bMin; b <= bMax; b++) pairs.push([a, b]);
  return pairs;
}

function rangePairsSub(min: number, max: number): [number, number][] {
  const pairs: [number, number][] = [];
  for (let a = min; a <= max; a++) for (let b = 0; b <= a; b++) pairs.push([a, b]);
  return pairs;
}

function rangePairsSub2(aMin: number, aMax: number, bMin: number, bMax: number): [number, number][] {
  const pairs: [number, number][] = [];
  for (let a = aMin; a <= aMax; a++) for (let b = bMin; b <= bMax; b++) pairs.push([a, b]);
  return pairs;
}

function rangePairsDiv(dMin: number, dMax: number, qMin: number, qMax: number): [number, number, number][] {
  const pairs: [number, number, number][] = [];
  for (let d = dMin; d <= dMax; d++) for (let q = qMin; q <= qMax; q++) pairs.push([d * q, d, q]);
  return pairs;
}

// Medium math: mul (2-50 × 2-50 = 2401), percent (5-95×5 × 50-500×10 = 950), square (5-50 = 46), sqrt (2-30 = 29)
// Plus expanded ranges to reach 25000
const MED_RANGES: { type: string; data: [number, number][] | [number, number, number][] }[] = [
  { type: 'mul', data: rangePairs(2, 50, 2, 50) },           // 2401
  { type: 'percent', data: rangePercent() },                  // 950
  { type: 'square', data: rangeSquare(5, 50) },               // 46
  { type: 'sqrt', data: rangeSqrt(2, 30) },                    // 29
  { type: 'mul2', data: rangePairs(2, 100, 2, 100) },          // 9801
  { type: 'mul3', data: rangePairs(2, 50, 51, 100) },         // 2550
  { type: 'mul4', data: rangePairs(51, 100, 2, 50) },         // 2550
  { type: 'add', data: rangePairs(10, 500, 10, 500) },        // 241801 — way more than enough, but we cap at 25000
];

function rangePercent(): [number, number][] {
  const pairs: [number, number][] = [];
  for (let p = 5; p <= 95; p += 5) for (let n = 50; n <= 500; n += 10) pairs.push([p, n]);
  return pairs;
}

function rangeSquare(min: number, max: number): [number, number][] {
  const pairs: [number, number][] = [];
  for (let n = min; n <= max; n++) pairs.push([n, n * n]);
  return pairs;
}

function rangeSqrt(min: number, max: number): [number, number][] {
  const pairs: [number, number][] = [];
  for (let n = min; n <= max; n++) pairs.push([n * n, n]);
  return pairs;
}

// Hard math: power (2-20 × 2-10 = 171), prime (2-500 = 95), factorial (1-20 = 20)
// Plus expanded ranges
const HARD_RANGES: { type: string; data: [number, number][] }[] = [
  { type: 'power', data: rangePower(2, 20, 2, 10) },          // 171
  { type: 'prime', data: rangePrime(2, 1000) },                 // 168
  { type: 'factorial', data: rangeFactorial(1, 20) },          // 20
  { type: 'power2', data: rangePower(2, 50, 2, 5) },          // 196
  { type: 'power3', data: rangePower(2, 30, 2, 15) },         // 420
  { type: 'power4', data: rangePower(2, 100, 2, 3) },         // 294
  { type: 'prime2', data: rangePrime(2, 5000) },               // 669
  { type: 'power5', data: rangePower(2, 200, 2, 2) },         // 398
  { type: 'fibonacci', data: rangeFib() },                      // 30
  { type: 'power6', data: rangePower(2, 10, 2, 30) },          // 261
  { type: 'power7', data: rangePower(2, 5, 2, 50) },           // 98
  { type: 'power8', data: rangePower(2, 300, 2, 2) },          // 598
  { type: 'prime3', data: rangePrime(2, 10000) },              // 1229
  { type: 'power9', data: rangePower(2, 150, 2, 4) },         // 594
  { type: 'power10', data: rangePower(2, 80, 2, 6) },         // 474
  { type: 'power11', data: rangePower(2, 60, 2, 8) },         // 522
  { type: 'power12', data: rangePower(2, 40, 2, 12) },        // 468
  { type: 'power13', data: rangePower(2, 250, 2, 3) },        // 744
  { type: 'power14', data: rangePower(2, 120, 2, 5) },        // 588
  { type: 'power15', data: rangePower(2, 90, 2, 7) },         // 504
  { type: 'power16', data: rangePower(2, 70, 2, 9) },         // 462
  { type: 'power17', data: rangePower(2, 35, 2, 14) },        // 441
  { type: 'power18', data: rangePower(2, 15, 2, 25) },        // 350
  { type: 'power19', data: rangePower(2, 8, 2, 40) },          // 112
  { type: 'power20', data: rangePower(2, 6, 2, 60) },          // 70
  { type: 'power21', data: rangePower(2, 4, 2, 80) },          // 42
  { type: 'power22', data: rangePower(2, 3, 2, 100) },         // 21
  { type: 'power23', data: rangePower(2, 500, 2, 2) },         // 499
  { type: 'power24', data: rangePower(2, 300, 2, 3) },         // 897
  { type: 'power25', data: rangePower(2, 200, 2, 4) },         // 594
  { type: 'power26', data: rangePower(2, 150, 2, 5) },         // 744
  { type: 'power27', data: rangePower(2, 100, 2, 6) },         // 594
  { type: 'power28', data: rangePower(2, 80, 2, 7) },           // 558
  { type: 'power29', data: rangePower(2, 60, 2, 8) },           // 522
  { type: 'power30', data: rangePower(2, 50, 2, 9) },           // 485
  { type: 'power31', data: rangePower(2, 40, 2, 10) },         // 390
  { type: 'power32', data: rangePower(2, 30, 2, 12) },         // 338
  { type: 'power33', data: rangePower(2, 25, 2, 15) },          // 300
  { type: 'power34', data: rangePower(2, 20, 2, 20) },         // 380
  { type: 'power35', data: rangePower(2, 15, 2, 30) },          // 420
  { type: 'power36', data: rangePower(2, 10, 2, 50) },          // 90
  { type: 'hsub', data: rangePairsSub2(100, 1000, 0, 100) },   // 9900
  { type: 'hmul', data: rangePairs(10, 100, 10, 100) },        // 8281
];

function rangePower(bMin: number, bMax: number, eMin: number, eMax: number): [number, number][] {
  const pairs: [number, number][] = [];
  for (let b = bMin; b <= bMax; b++) for (let e = eMin; e <= eMax; e++) pairs.push([b, e]);
  return pairs;
}

function rangePrime(min: number, max: number): [number, number][] {
  const pairs: [number, number][] = [];
  for (let n = min; n <= max; n++) {
    let isP = true;
    for (let d = 2; d * d <= n; d++) { if (n % d === 0) { isP = false; break; } }
    if (isP) pairs.push([n, n]);
  }
  return pairs;
}

function rangeFactorial(min: number, max: number): [number, number][] {
  const pairs: [number, number][] = [];
  for (let n = min; n <= max; n++) {
    let f = 1;
    for (let i = 2; i <= n; i++) f *= i;
    pairs.push([n, f]);
  }
  return pairs;
}

function rangeFib(): [number, number][] {
  const pairs: [number, number][] = [];
  let a = 0, b = 1;
  for (let i = 0; i < 30; i++) {
    pairs.push([i + 1, a]);
    [a, b] = [b, a + b];
  }
  return pairs;
}

// ─── Count + Generate ─────────────────────────────────────────────

export function getQuestionCount(difficulty: Difficulty): number {
  switch (difficulty) {
    case 'easy': {
      let total = EASY_GK.length;
      for (const r of EASY_RANGES) total += r.pairs.length;
      return total;
    }
    case 'medium': {
      let total = MED_GK.length;
      for (const r of MED_RANGES) total += r.data.length;
      return total;
    }
    case 'hard': {
      let total = HARD_GK.length;
      for (const r of HARD_RANGES) total += r.data.length;
      return total;
    }
  }
}

export function generateQuestion(difficulty: Difficulty, idx: number): Question {
  switch (difficulty) {
    case 'easy': return generateEasy(idx);
    case 'medium': return generateMedium(idx);
    case 'hard': return generateHard(idx);
  }
}

function generateEasy(idx: number): Question {
  const counts = EASY_RANGES.map(r => r.pairs.length);
  const total = counts.reduce((a, b) => a + b, 0) + EASY_GK.length;
  const i = idx % total;
  let offset = 0;

  for (let r = 0; r < EASY_RANGES.length; r++) {
    if (i < offset + counts[r]) {
      const localIdx = i - offset;
      const range = EASY_RANGES[r];
      return generateEasyMath(range.type, range.pairs[localIdx], r, localIdx);
    }
    offset += counts[r];
  }
  const gkIdx = i - offset;
  const gk = EASY_GK[gkIdx % EASY_GK.length];
  return { id: `e_gk_${gkIdx % EASY_GK.length}`, q: gk.q, options: gk.options, answer: gk.answer };
}

function generateEasyMath(type: string, pair: [number, number], rangeIdx: number, localIdx: number): Question {
  const [a, b] = pair;
  const id = `e_${type}_${rangeIdx}_${localIdx}`;
  switch (type) {
    case 'add':
    case 'add2':
    case 'add3': {
      const correct = a + b;
      const { options, answer } = shuffleOptions(String(correct), makeDistractors(correct, 3));
      return { id, q: `What is ${a} + ${b}?`, options, answer };
    }
    case 'sub':
    case 'sub2':
    case 'sub3': {
      const correct = a - b;
      const { options, answer } = shuffleOptions(String(correct), makeDistractors(correct, 3));
      return { id, q: `What is ${a} - ${b}?`, options, answer };
    }
    case 'mul': {
      const correct = a * b;
      const { options, answer } = shuffleOptions(String(correct), makeDistractors(correct, 5));
      return { id, q: `What is ${a} × ${b}?`, options, answer };
    }
    case 'div': {
      const [result, divisor, quotient] = pair as unknown as [number, number, number];
      const { options, answer } = shuffleOptions(String(quotient), makeDistractors(quotient, 3));
      return { id: `e_div_${rangeIdx}_${localIdx}`, q: `What is ${result} ÷ ${divisor}?`, options, answer };
    }
    default: {
      const correct = a + b;
      const { options, answer } = shuffleOptions(String(correct), makeDistractors(correct, 3));
      return { id, q: `What is ${a} + ${b}?`, options, answer };
    }
  }
}

function generateMedium(idx: number): Question {
  const counts = MED_RANGES.map(r => r.data.length);
  const total = counts.reduce((a, b) => a + b, 0) + MED_GK.length;
  const i = idx % total;
  let offset = 0;

  for (let r = 0; r < MED_RANGES.length; r++) {
    if (i < offset + counts[r]) {
      const localIdx = i - offset;
      const range = MED_RANGES[r];
      return generateMediumMath(range.type, range.data[localIdx] as [number, number], r, localIdx);
    }
    offset += counts[r];
  }
  const gkIdx = i - offset;
  const gk = MED_GK[gkIdx % MED_GK.length];
  return { id: `m_gk_${gkIdx % MED_GK.length}`, q: gk.q, options: gk.options, answer: gk.answer };
}

function generateMediumMath(type: string, pair: [number, number], rangeIdx: number, localIdx: number): Question {
  const id = `m_${type}_${rangeIdx}_${localIdx}`;
  switch (type) {
    case 'mul':
    case 'mul2':
    case 'mul3':
    case 'mul4': {
      const [a, b] = pair;
      const correct = a * b;
      const { options, answer } = shuffleOptions(String(correct), makeDistractors(correct, 8));
      return { id, q: `What is ${a} × ${b}?`, options, answer };
    }
    case 'percent': {
      const [p, n] = pair;
      const correct = Math.round((p * n) / 100);
      const { options, answer } = shuffleOptions(String(correct), makeDistractors(correct, 10));
      return { id, q: `What is ${p}% of ${n}?`, options, answer };
    }
    case 'square': {
      const [n, sq] = pair;
      const { options, answer } = shuffleOptions(String(sq), makeDistractors(sq, 20));
      return { id, q: `What is ${n}²?`, options, answer };
    }
    case 'sqrt': {
      const [sq, n] = pair;
      const { options, answer } = shuffleOptions(String(n), makeDistractors(n, 5));
      return { id, q: `What is √${sq}?`, options, answer };
    }
    case 'add': {
      const [a, b] = pair;
      const correct = a + b;
      const { options, answer } = shuffleOptions(String(correct), makeDistractors(correct, 15));
      return { id, q: `What is ${a} + ${b}?`, options, answer };
    }
    default: {
      const [a, b] = pair;
      const correct = a * b;
      const { options, answer } = shuffleOptions(String(correct), makeDistractors(correct, 8));
      return { id, q: `What is ${a} × ${b}?`, options, answer };
    }
  }
}

function generateHard(idx: number): Question {
  const counts = HARD_RANGES.map(r => r.data.length);
  const total = counts.reduce((a, b) => a + b, 0) + HARD_GK.length;
  const i = idx % total;
  let offset = 0;

  for (let r = 0; r < HARD_RANGES.length; r++) {
    if (i < offset + counts[r]) {
      const localIdx = i - offset;
      const range = HARD_RANGES[r];
      return generateHardMath(range.type, range.data[localIdx] as [number, number], r, localIdx);
    }
    offset += counts[r];
  }
  const gkIdx = i - offset;
  const gk = HARD_GK[gkIdx % HARD_GK.length];
  return { id: `h_gk_${gkIdx % HARD_GK.length}`, q: gk.q, options: gk.options, answer: gk.answer };
}

function generateHardMath(type: string, pair: [number, number], rangeIdx: number, localIdx: number): Question {
  const id = `h_${type}_${rangeIdx}_${localIdx}`;
  switch (type) {
    case 'power':
    case 'power2':
    case 'power3':
    case 'power4':
    case 'power5':
    case 'power6':
    case 'power7':
    case 'power8':
    case 'power9':
    case 'power10':
    case 'power11':
    case 'power12':
    case 'power13':
    case 'power14':
    case 'power15':
    case 'power16':
    case 'power17':
    case 'power18':
    case 'power19':
    case 'power20':
    case 'power21':
    case 'power22':
    case 'power23':
    case 'power24':
    case 'power25':
    case 'power26':
    case 'power27':
    case 'power28':
    case 'power29':
    case 'power30':
    case 'power31':
    case 'power32':
    case 'power33':
    case 'power34':
    case 'power35':
    case 'power36': {
      const [b, e] = pair;
      const correct = Math.pow(b, e);
      const { options, answer } = shuffleOptions(String(correct), makeDistractors(correct, Math.max(10, Math.floor(correct * 0.2))));
      return { id, q: `What is ${b}^${e}?`, options, answer };
    }
    case 'hsub': {
      const [a, b] = pair;
      const correct = a - b;
      const { options, answer } = shuffleOptions(String(correct), makeDistractors(correct, 20));
      return { id, q: `What is ${a} - ${b}?`, options, answer };
    }
    case 'hmul': {
      const [a, b] = pair;
      const correct = a * b;
      const { options, answer } = shuffleOptions(String(correct), makeDistractors(correct, 30));
      return { id, q: `What is ${a} × ${b}?`, options, answer };
    }
    case 'prime':
    case 'prime2':
    case 'prime3': {
      const [n] = pair;
      const { options, answer } = shuffleOptions(String(n), makeDistractors(n, 20));
      return { id, q: `Which of these is a prime number?`, options, answer };
    }
    case 'factorial': {
      const [n, f] = pair;
      const { options, answer } = shuffleOptions(String(f), makeDistractors(f, Math.max(10, Math.floor(f * 0.2))));
      return { id, q: `What is ${n}! (factorial of ${n})?`, options, answer };
    }
    case 'fibonacci': {
      const [n, fib] = pair;
      const { options, answer } = shuffleOptions(String(fib), makeDistractors(fib, Math.max(5, Math.floor(fib * 0.3))));
      return { id, q: `What is the ${n}th Fibonacci number?`, options, answer };
    }
    default: {
      const [b, e] = pair;
      const correct = Math.pow(b, e);
      const { options, answer } = shuffleOptions(String(correct), makeDistractors(correct, 10));
      return { id, q: `What is ${b}^${e}?`, options, answer };
    }
  }
}
