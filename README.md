Job Board Web Application

A simple Job Board Web Application that allows users to create accounts and view job listings.
This project demonstrates a basic full-stack web application using HTML, CSS, Node.js, and Express.

📌 Features

User Signup and Authentication

View Job Listings

Backend API using Express.js

Simple frontend interface

Organized backend routes

🛠️ Technologies Used

Frontend

HTML5

CSS3

Backend

Node.js

Express.js

Database

MySQL (for storing user and job data)

Tools

VS Code

Git & GitHub

XAMPP / MySQL Server

📂 Project Structure
job-board/
│
├── signup.html          # User signup page
├── style.css            # Styling for frontend
│
└── server/
    │
    ├── package.json     # Node dependencies
    ├── package-lock.json
    │
    ├── routes/
    │     ├── auth.js    # Authentication routes
    │     └── jobs.js    # Job related routes
    │
    └── node_modules/    # Installed dependencies
⚙️ Installation and Setup
1️⃣ Clone the repository
git clone https://github.com/your-username/job-board.git
2️⃣ Open the project
cd job-board/server
3️⃣ Install dependencies
npm install
4️⃣ Start the server
node server.js

or if using nodemon:

nodemon server.js
5️⃣ Open the frontend

Open:

signup.html

in your browser.

🧪 API Routes
Authentication
POST /auth/signup
POST /auth/login
Jobs
GET /jobs
POST /jobs
📷 Screenshots

You can add screenshots here of:

Signup Page

Job Listings

Server API response

Example:

![Signup Page](images/signup.png)
🎯 Purpose of the Project

This project was created to:

Practice full-stack web development

Understand Node.js routing

Learn backend API development

Work with database integration

🚀 Future Improvements

Add job posting feature

Admin dashboard

Job search and filters

User profile management

Deploy application online

👨‍💻 Author

Sweekar D. S. Bangera

MCA Student – St Aloysius (Deemed to be University)
Interested in Software Development and Full Stack Web Technologies

GitHub: https://github.com/Sweekar2116
