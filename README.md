# CODEBREAK

An encryption-based challenge game built around the Caesar Cipher.

---

## 🎯 About the Project

**CODEBREAK** is a solo encrypted-message decryption game. The player receives an intercepted message encoded with a `+1` Caesar Cipher and must recover the original plaintext message.

### Core Game Flow

1. A message is randomly selected from a predefined pool of 10 mission messages.
2. The message is encrypted using a Caesar Cipher (`+1` shift).
3. The encrypted message is shown to the player.
4. The player enters their decrypted answer.
5. The answer is compared against the original message (exact match).
6. The player receives **+10 points** for a correct decryption or **0 points** for an incorrect answer (or timeout in the web version).

---

## 🔐 Caesar Cipher

The Caesar Cipher is a classic substitution cipher where each letter in a message is shifted by a fixed number of positions in the alphabet.

CODEBREAK currently uses a **`+1` character shift**:

- Uppercase letters `A`–`Y` shift forward by 1 (`A → B`, `B → C`, ..., `Y → Z`), and `Z` wraps around to `A`.
- Lowercase letters `a`–`y` shift forward by 1 (`a → b`, `b → c`, ..., `y → z`), and `z` wraps around to `a`.
- Spaces and any non-alphabetic characters remain unchanged.

**Example:**

```text
Original:  ATTACK
Encrypted: BUUBDL
```

To decrypt a message, shift each letter backward by `1` position (for example, `B → A` and `A → Z`).

---

## 🧠 Core C Implementation

The original/core game implementation was developed in **C** (`backend.c`) as my own work. It serves as the foundation for the game rules and demonstrates core C programming concepts in practice:

- **Variables & Data Types**: `char`, `int`, and character arrays/pointers
- **Control Flow**: `if` / `else if` / `else` branching and `while` loops
- **Arrays & Strings**: Fixed-size character buffers (`code_name`, `original_code`, `encrypted_code`, `decrypted_code`) and a string array (`messages[]`) holding the 10-message pool
- **Pointers**: Pointer traversal (`ptr1`, `ptr2`) to encrypt the message character by character
- **Standard Library String Handling**: `strcpy()`, `strcmp()`, and `strcspn()`
- **Random Number Generation**: `rand()`, `srand()`, and `time(NULL)` to pick a random message each run
- **Character Manipulation**: ASCII range checks and `+1` shifting with `Z → A` and `z → a` wraparound
- **Console Input & Functions**: Standard I/O and library functions (`printf()`, `scanf()`, `getchar()`, `fgets()`) inside `main()`

> **Note:** Although the source file is named `backend.c`, it is a standalone command-line C program — it does not run as a web server or backend API for the website.

---

## 🌐 Web Version

The project was later recreated as an interactive browser experience so anyone can play without compiling C code locally:

- **HTML (`index.html`)** — Defines the semantic page structure, including the Start Screen, Operator Code Name entry, Active Mission terminal, Result audit view, and How to Play / C Reference modals.
- **CSS (`styles.css`)** — Implements the dark terminal visual design, typography hierarchy, grid layout, and responsive behavior across desktop and mobile screens.
- **JavaScript (`game.js`)** — Recreates the C game logic in the browser (the same 10-message pool, Caesar `+1` encryption, and strict case-sensitive matching), and adds a 60-second mission countdown timer, character-by-character alignment audit, collapsible cipher reference table, and optional Web Audio feedback.
- **Assets (`assets/operator-terminal.jpg`)** — Visual terminal operator illustration displayed on the landing screen.

---

## 🤖 AI Assistance & Development Transparency

This project was developed with the assistance of AI tools. AI was used primarily to help with the web frontend, UI ideas, implementation guidance, debugging, refinement, and development assistance. The original/core C implementation and its programming logic were written and implemented by me.

This project is not presented as having been coded entirely manually on the web side. I am continuing to learn, review, and improve the codebase myself, and I plan to explore more advanced AI integration in future versions.

---

## 🚀 Future Plans

The following features are **planned for future iterations** and are not yet implemented:

- Additional difficulty levels (larger shifts, variable keys, shorter timers)
- Additional encryption and cipher types beyond Caesar `+1`
- Improved scoring mechanics (streak bonuses, time-based multipliers)
- Persistent high-score tracking
- Additional game modes (multi-round survival, custom message pools)
- Multiplayer or head-to-head decryption challenges
- Improved keyboard navigation and accessibility refinements
- Deeper, functional AI integration (e.g., adaptive hints or generated mission briefings)
- Broader security and classical cryptography learning modules
- Continued polish across the web interface

---

## 🛠️ Technologies Used

| Technology | Purpose |
| :--- | :--- |
| **C** | Original/core game implementation (`backend.c`) |
| **HTML** | Web structure and layout (`index.html`) |
| **CSS** | Web design, styling, and responsive interface (`styles.css`) |
| **JavaScript** | Web game logic, timer, and UI interaction (`game.js`) |
| **Git / GitHub** | Version control and project hosting |

---

## 📁 Project Structure

```text
CODEBREAK/
├── assets/
│   └── operator-terminal.jpg          # Landing screen illustration
├── backend.c                          # Original/core C implementation
├── index.html                         # Web app HTML structure
├── styles.css                         # Web app styling and responsive layout
├── game.js                            # Web game engine (Caesar +1 & UI logic)
├── Codebreak_ Decrypt the Mission.png # Project concept banner artwork
├── .gitignore                         # Ignores compiled binaries and editor files
└── README.md                          # Project documentation
```

---

## ▶️ How to Run

### 1. Run the C Version

Make sure you have **GCC** installed.

**On Windows (MinGW / PowerShell or Command Prompt):**

```bash
gcc backend.c -o backend.exe
.\backend.exe
```

**On Linux / macOS:**

```bash
gcc backend.c -o backend
./backend
```

### 2. Run the Web Version

Because the web version uses static HTML, CSS, and JavaScript with no external build tools or dependencies:

- **Option A (Direct):** Open `index.html` directly in any modern web browser.
- **Option B (Local Static Server):** Serve the project folder with any static file server (such as VS Code Live Server or `npx serve`) and open the served URL in your browser.

---

## 🎮 How to Play

1. **Start the game** and enter your operator code name.
2. **Inspect the encrypted message** — every letter has been shifted forward by `+1` in the alphabet.
3. **Decode the message** by shifting each letter backward by `1` while keeping capitalization and spaces exact.
4. **Submit your answer** (within 60 seconds in the web version):
   - Exact match → **DECRYPTION SUCCESSFUL! (+10 POINTS)**
   - Mismatch or timeout → **DECRYPTION FAILED! (0 POINTS)**

---

## 📸 Screenshots / Demo

> **Placeholder — Live Gameplay Screenshots Coming Soon**
>
> Live screenshots of the C command-line interface and the active web terminal will be added here after capturing them from a live session.
> *(Note: `Codebreak_ Decrypt the Mission.png` in the root directory is a concept banner graphic rather than a live UI screenshot.)*

---

## 📚 What I Learned

Building CODEBREAK helped me practice and understand:

- Core **C programming** fundamentals (types, conditionals, loops, arrays)
- **Problem solving** by breaking a cipher game into clear input, transform, and verification steps
- **String manipulation** (`strcpy`, `strcmp`, `strcspn`, null-terminated strings) and **pointer arithmetic**
- Using standard library **functions** and **randomization** (`rand`, `srand`, `time`)
- Basic **encryption concepts** (character shifting and alphabet wraparound)
- **Translating programming logic** from a console C program into an interactive **HTML / CSS / JavaScript** web environment
- Organizing and documenting a repository for **Git / GitHub**
- Working responsibly and transparently with **AI as a development assistant**

---

## 🔮 Future Vision

CODEBREAK is an evolving learning project. As I build stronger foundations in C, web development, and software engineering, I want to expand this project step by step—introducing deeper cryptography concepts, cleaner architecture, and meaningful AI-assisted features rather than treating AI as a decorative add-on.

---

## 👨‍💻 Developer

- **GitHub:** [https://github.com/rohitmishra05](https://github.com/rohitmishra05)

---

## 📬 Contact / Feedback

For reviews and feedback: [rm4178186@gmail.com](mailto:rm4178186@gmail.com)

---

Built with curiosity and logic and a little bit of madness by an orthodox developer.

