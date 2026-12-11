-- Run ONCE as the MySQL root user to create the databases and a least-privilege app user.
--   mysql -u root -p < database/setup.sql
-- Replace CHANGE_ME with a strong password and put the same value in server/.env and server/.env.test.

CREATE DATABASE IF NOT EXISTS afterhours CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS afterhours_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

CREATE USER IF NOT EXISTS 'afterhours_user'@'localhost' IDENTIFIED BY 'CHANGE_ME';

-- Only what the app needs on its own databases: no GRANT OPTION, no access to other databases.
-- CREATE/DROP/ALTER/INDEX/REFERENCES are needed by `npm run db:init` and the test setup.
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, ALTER, INDEX, REFERENCES ON afterhours.* TO 'afterhours_user'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, ALTER, INDEX, REFERENCES ON afterhours_test.* TO 'afterhours_user'@'localhost';
FLUSH PRIVILEGES;
