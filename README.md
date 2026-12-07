# OpticFeed


## Running the Project
This project requires:
- Node.js (version 22+)
- MySQL 8.0.46 (ensure the "mysql" command is recognized in a terminal): Installation guide [here.](https://dev.mysql.com/doc/mysql-getting-started/en/)
- Homebrew (if using MacOS)

- WSL with an Ubuntu instance, if your machine is on Windows (only if deploying on EC2). This is used for recognizing rsync in deploy.sh.

### Running Locally (localhost)
1. Ensure MySQL Server is configured to run as a Windows service with name "MySQL80" (if on Windows).
2. Setup MySQL Server so it contains a named database for this project and an account to manage the server.
3. Create a .env file containing your user credentials and MySQL Server configurations (see .env.example for values to fill in)
4. Clone this repository on your machine
5. Open a terminal (WSL or Git Bash for Windows) and navigate to this project directory
6. For an existing database, apply pending schema migrations before starting the app:
```
npm run db:migrate
```
7. Run this project by calling the script:
```
./start.sh
```
NOTE: The script must be run as an administrator (once) in order to start the MySQL server.

8. Navigate to http://localhost:3000 on a browser.

See start.sh for a list of optional parameters, such as setting the port number for the website to run on.

### Running with Amazon EC2 instance
1. Clone this repository on your machine
2. Copy the deploy folder in the project directory to your EC2 instance using your EC2 key:
```
scp -i ~/(path to key)/mykey.pem -r deploy ubuntu@<PUBLIC-IP>:~
```
3. SSH into your EC2 instance in a terminal with
```
ssh -i ~/(path to key)/mykey.pem ubuntu@<PUBLIC-IP>
```
4. Run the EC2 setup script on your EC2 instance terminal:
```
sudo bash deploy/setup-ec2.sh
```
5. Run deploy.sh on your local machine (using WSL if on Windows) with the command:
```
./deploy/deploy.sh -h <PUBLIC-IP> -i ~/(path to key)/mykey.pem
```
The deploy script runs unit and E2E tests before copying files. Configure `.env.test` with the dedicated `opticfeed_test` database and install the Playwright Chromium browser first; a test failure prevents deployment.
6. Navigate to your public IP website to view the project.


## Testing

The project has unit/component tests with Jest and React Testing Library, and browser end-to-end tests with Playwright.

### One-time setup

1. Install the project dependencies with `npm install`.
2. Install the Playwright Chromium browser:
   ```
   npx playwright install chromium
   ```
3. Create a dedicated MySQL database and user (for example, in MySQL Workbench):
   ```
   CREATE DATABASE opticfeed_test;
   CREATE USER 'opticfeed_test'@'localhost' IDENTIFIED BY 'choose-a-test-only-password';
   GRANT ALL PRIVILEGES ON opticfeed_test.* TO 'opticfeed_test'@'localhost';
   ```
   Do not point test settings at your development or production database.
4. Copy `.env.test.example` to `.env.test` and fill in the test database credentials. Keep `.env.test` private; it is ignored by Git.

The seed command refuses to run unless `DB_NAME` is exactly `opticfeed_test`. It creates or seeds the test schema without resetting any database.

### Run tests

Run focused unit/component tests:
```
npm run test:unit
```

Seed the isolated test database and run Playwright journeys:
```
npm run test:e2e
```

The E2E command builds the app with test-only environment settings before starting the production server.

The browser tests use the seeded `user123` account (`Password_123`) and clean up records and profile-picture files they create.