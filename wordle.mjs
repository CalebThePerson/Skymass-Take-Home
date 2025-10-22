import { SkyMass } from "@skymass/skymass";
import fs from 'fs'

const sm = new SkyMass({ key: process.env["SKYMASS_KEY"] });

//Constants and Configurable Variables
const INCORRECTLETTERS = [
  "A ❌", "B ❌", "C ❌", "D ❌", "E ❌",
  "F ❌", "G ❌", "H ❌", "I ❌", "J ❌",
  "K ❌", "L ❌", "M ❌", "N ❌", "O ❌",
  "P ❌", "Q ❌", "R ❌", "S ❌", "T ❌",
  "U ❌", "V ❌", "W ❌", "X ❌", "Y ❌",
  "Z ❌"
];

const CORRECTLETTERS = [
  "A ✅", "B ✅", "C ✅", "D ✅", "E ✅",
  "F ✅", "G ✅", "H ✅", "I ✅", "J ✅",
  "K ✅", "L ✅", "M ✅", "N ✅", "O ✅",
  "P ✅", "Q ✅", "R ✅", "S ✅", "T ✅",
  "U ✅", "V ✅", "W ✅", "X ✅", "Y ✅",
  "Z ✅"
];

const CLOSELETTERS = [
  "A ⚠️", "B ⚠️", "C ⚠️", "D ⚠️", "E ⚠️",
  "F ⚠️", "G ⚠️", "H ⚠️", "I ⚠️", "J ⚠️",
  "K ⚠️", "L ⚠️", "M ⚠️", "N ⚠️", "O ⚠️",
  "P ⚠️", "Q ⚠️", "R ⚠️", "S ⚠️", "T ⚠️",
  "U ⚠️", "V ⚠️", "W ⚠️", "X ⚠️", "Y ⚠️",
  "Z ⚠️"
];

const WORDBANK = [
  "apple","bread","crane","dance","eagle","flame","grape","heart","image","joker",
  "knife","lemon","mango","noble","ocean","pearl","queen","raven","snake","tiger",
  "umbra","vivid","waste","xenon","yield","zebra","align","brave","clear","dream",
  "elitte","fancy","giant","honey","ivory","jolly","karma","linen","magic","nifty",
  "optic","pride","quick","rouge","shiny","tango","ultra","vigor","whale","xylem",
  "young","zesty","actor","basic","candy","doubt","entry","fence","giant","habit",
  "index","jewel","kitty","laugh","model","novel","offer","piano","quest","river",
  "solid","truly","unite","valid","watch","xerox","yacht","zonal","alert","baker",
  "chief","delta","earth","focal","globe","hotel","inbox","joint","knife","lunar",
  "metro","north","orbit","plant","quake","realm","score","table","unity","vapor",
  "wrist","xenon","yield","zebra"
];

var wordleWord = "Gross";
const ALLOWEDGUESSES = 5;

//Generating a word before the app starts
GenerateNewWordle();


//This creates the whole page you are seeing
sm.page("/Wordle", async (ui) => {
  //Creating a state, in order to trigger UI events, similar to React
  const state = ui.getState(() => ({
    showText: false,
    guesses: [],
    showModal: false,
    buttonDisabled: false,
    highestAccuracy: 0,
    won: false,
    startTime: Date.now(),
    endTime: 0
  })) 

  // Creating the table that holds the guesses
  ui.table("static", state.guesses, {
    size: "rows", 
    columns: {"*" : {search:false}},
  });

  //Input Field
  const inputField = ui.string("req_string", {
    label: "Enter your Guess",
    placeholder: "A Good Starter Word is Crate",
    required: true,
    maxLength: 5,
    minLength: 5,
  });

  //Some formatting for the buttons and the buttons

  ui.md`{button} {how-to-play} {play-again}`;
  const submitBtn = ui.button("button", {
    label: "Submit",
    disabled: state.buttonDisabled,
    placeholder: "left",
    size: "m"
  });

  const howBtn = ui.button("how-to-play", {
    label: "How to Play",
    size: "m"
  });

  const playBtn = ui.button("play-again", {
    label:"Reset / Randomize",
    size: "m"
  });


  //Actions if the buttons were clicked
  if (howBtn.didClick){
    await ui.modal("how-to", async(ui) => {
      ui.md`
      # Welcome to my Wordle Project
      Go ahead and enter your guess in the search bar.  
      You have 5 chances to get the word.  
      Be sure not to use letters, as anything else will simply waste your guess  
      Good Luck :D
      `;
    })
  };

  if (playBtn.didClick){
    //Reseting the state variables
    ui.setState({
    showText: false,
    guesses: [],
    showModal: false,
    buttonDisabled: false,
    highestAccuracy: 0,
    won: false,
    startTime: Date.now(),
    endTime: 0})
    GenerateNewWordle()
  };

  //If button is clicked we update the state
  if (submitBtn.didClick && inputField.isReady){
    const { feedback, accuracy } = Comparetimes(inputField.val)
    const numberOfGuesses = state.guesses.length + 1
    const newGuessses = [...state.guesses,{Attempt: numberOfGuesses, Guess: feedback, Accuracy: `${accuracy*100}%`} ]
    const newMax = Math.max(state.highestAccuracy, accuracy)
    ui.setState({guesses: newGuessses, highestAccuracy: newMax})
  };

    //This part handles when we reach 5 or more guesses so we cant go over 
    if (state.guesses.length == ALLOWEDGUESSES ){

      ui.setState({buttonDisabled:true, showModal: true,  endTime: Date.now()})
      if (state.highestAccuracy == 1){
        ui.setState({won: true})
      }
    } else if (state.highestAccuracy == 1){ //Handles if we get it in less than 5 guesses
        ui.setState({showModal: true, won: true, highestAccuracy: 0, buttonDisabled: true, endTime: Date.now()})

    };

    // Our End Game Screen // Modal
    if (state.showModal == true){
      // STRETCH GOAL: CONVERT THIS MODAL TO A FUNCTION FOR READABILITy
      const outer = ui
      saveStats(Math.round((state.endTime-state.startTime)/1000) , {won: state.won, attempts: state.guesses.length}) // Saving the stats 
      const formatting = {align: "center", size: "xl"}
        await ui.modal("modal", async (ui) => {
            //State Variable inside modal
            const modalState = ui.getState(() => ({
              gameLabels: [],
              gameData: [],
              timeData: [],
              gamesWon: 0,
              view: false,
              gameCount: 0,
              currStreak: 0
            }));



            ui.txt("win-text", state.won ? "Congrats on Solving the Worlde" : `Better luck next time, it was ${wordleWord.toUpperCase()}`, formatting );
            ui.txt("Description", "You can play again or View your stats", formatting);
            ui.txt("Good-Luck", "Good Luck", formatting);

            const playAgain = ui.button("playAgain", {
              label : "Play Again", placeholder: "middle"
            });

            const viewStats = ui.button("view-stats", {
              label : "View Stats", align: "center"
            });

             

            if (playAgain.didClick){
              //Regenerate the word of the day, close modal, and reset the guesses // views
              GenerateNewWordle()
              //Reseting state variables that we keep 
              outer.setState({
                guesses: [],
                won: false,
                highestAccuracy: 0,
                buttonDisabled: false,
                showModal: false,
                startTime: Date.now(),
                endTime: 0
              });
              ui.close();
            };

            if (viewStats.didClick) {
              // Loading the stats, filtering it, and getting stats from the data we loaded
              const {games, times} = GetStats();
              const {labels, data, successfulGames, currentStreak} = parseStats(games);

              //Updating the state
              ui.setState({gameLabels: labels, gameData: data, timeData: times, gamesWon: successfulGames, view: true, gameCount: games.length, currStreak: currentStreak});
            };
             ui.md`
            {playAgain} ~ {:view-stats}

            {stats}
            {stats2}
            
            {Histogram}

            {Line Chart}
              
            `;
            const textFormatting = {size: "l"};
            ui.txt("stats", modalState.view ? `Here is your current win percentage ${ (modalState.gamesWon.length/(modalState.gameCount-1) * 100).toFixed(1)}%, out of ${modalState.gameCount-1} games`: "", textFormatting);
            ui.txt("stats2", modalState.view? `Your current win streak is ${modalState.currStreak}`: "",textFormatting );
            
            //Our charts
            ui.barChart("Histogram",{
              label : "Attempts per Sucessful game",
              size : "stretch",
              data : {
                labels: modalState.gameLabels.map(l =>  `Attempt ${l}`),
                datasets: [{label: "Wins", data: modalState.gameData}]
              }
            } );

            ui.lineChart("Line Chart", {
              label: "How long it takes you",
              size: "stretch",
              data : {
                labels: modalState.timeData.map((_,i) => `Attempt ${i+1}`),
                datasets: [{label: "Time Taken in Seconds", data: modalState.timeData}]
              }
            });

            });
          //So we can close the modal when we click the x button
          outer.setState({showModal: false})
          };

});

//Functions that do non UI work
function Comparetimes(inputWord){
  // Takes in a guess, converts the guess and wordle word to an array
  // We iterate through each of the points and determine if theres a match, or if the letter is in the wordle word
  const wordle = wordleWord.toUpperCase().split('');
  const input = inputWord.toUpperCase().split('');
  var feedbackString = "";
  var accuracy = 0;

  // Here we can do a for loop and access both because they will both be the same length 
  for (let i = 0; i < wordle.length; i++){
    const index = input[i].charCodeAt(0) - 65;
    if (wordle[i] == input[i]) {
      feedbackString += CORRECTLETTERS[index];
      accuracy += 1;
    }
    else if (wordle.includes(input[i])){
      feedbackString += CLOSELETTERS[index];
    } else {
      feedbackString += INCORRECTLETTERS[index];
    }
  }
  return { feedback: feedbackString, accuracy: accuracy / 5 };
}


function GenerateNewWordle(){
    wordleWord = WORDBANK[Math.floor(Math.random() * WORDBANK.length)];
    console.log(wordleWord); // Only if you wanna cheat via the console lol
}


function GetStats(){
  //Opening the CSV we've created, and parsing it
  const csvData = fs.readFileSync("time.csv", "utf-8");
  const lines = csvData.trim().split('\n');
  const times = lines.map(line => line.trim()); // This is an array of times  

  const gamesData = fs.readFileSync("games.csv", "utf-8");
  const line = gamesData.trim().split('\n');
  
  const games = line.slice(1).map(l => {
    const [W, A] = l.split(',').map(x => x.trim());
    return {
      won: W.toLowerCase() === "true",
      attempts : A ? Number(A) :0
    }
  })
  return {games,times};

};

function saveStats(time, newEntry){
  //inputs is the time it took, and the win:attempts ratio
  //Saving it and creating a csv of these things if they don't already exist
  if (!fs.existsSync('games.csv')) {
    fs.writeFileSync('games.csv', 'won,attempts\n', 'utf8');
  }

  if (!fs.existsSync('time.csv')) {
    fs.writeFileSync('time.csv', 'utf8');
  }

  const newLIne =  `\n${newEntry.won},${newEntry.attempts}`
  fs.appendFileSync("games.csv", newLIne ,"utf-8");

  const newTime = `\n${time}`
  fs.appendFileSync("time.csv", newTime, "utf-8");
};


function parseStats(gameData){
  const successfulGames = gameData.filter(game => game.won);
  const maxAttempts = Math.max(...successfulGames.map(g => g.attempts));
  const currentStreak = (() => {
  let streak = 0;
  for (let i = gameData.length - 1; i >= 0; i--) {
    if (gameData[i].won) streak++;
    else break;
  }
  return streak;
})();

  //Data for our histogram
  const histogram = {};
  for (let i = 1; i <= maxAttempts; i++) histogram[i] = 0;
  successfulGames.forEach(g => histogram[g.attempts]++);
  const labels = Object.keys(histogram);
  const data = Object.values(histogram);

  return {labels, data, successfulGames, currentStreak};
};