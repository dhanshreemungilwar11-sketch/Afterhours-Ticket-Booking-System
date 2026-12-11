-- 001: the original schema (users, events, bookings).
-- Written with CREATE TABLE IF NOT EXISTS so it is safe on a database that the
-- old setup script already created. Later changes are separate, numbered files.
-- AFTERHOURS schema (MySQL 8.0+). Safe to run repeatedly: tables are only created if missing.
-- All DATETIME values are UTC. Money is DECIMAL, never FLOAT.

CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(254) NOT NULL,
  password_hash CHAR(60)     NOT NULL,                      -- bcrypt hash, never the password
  role          ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
  created_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  CONSTRAINT uq_users_email UNIQUE (email)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS events (
  id              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  event_code      VARCHAR(20)   NOT NULL,                   -- stored uppercase, never reused
  name            VARCHAR(150)  NOT NULL,
  venue           VARCHAR(200)  NOT NULL,
  category        ENUM('concert', 'conference', 'sports', 'theatre') NOT NULL,
  event_date      DATETIME      NOT NULL,                   -- start time, UTC
  ticket_price    DECIMAL(10,2) NOT NULL,
  total_seats     INT UNSIGNED  NOT NULL,                   -- capacity
  available_seats INT UNSIGNED  NOT NULL,                   -- UNSIGNED: can never go negative
  deleted_at      DATETIME(3)   NULL,                       -- soft delete keeps booking history intact
  created_at      DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at      DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  CONSTRAINT uq_events_code UNIQUE (event_code),
  CONSTRAINT chk_events_price CHECK (ticket_price >= 0),
  CONSTRAINT chk_events_total_seats CHECK (total_seats > 0),
  CONSTRAINT chk_events_available_seats CHECK (available_seats <= total_seats),
  INDEX idx_events_date (event_date),
  INDEX idx_events_category_date (category, event_date),
  INDEX idx_events_price (ticket_price),
  INDEX idx_events_name (name),
  INDEX idx_events_venue (venue)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS bookings (
  id           INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  booking_ref  CHAR(9)       NOT NULL,                      -- e.g. AH-7F3K2Q, shown to the customer
  user_id      INT UNSIGNED  NOT NULL,
  event_id     INT UNSIGNED  NOT NULL,
  tickets      INT UNSIGNED  NOT NULL,
  unit_price   DECIMAL(10,2) NOT NULL,                      -- price snapshot at booking time
  total_price  DECIMAL(12,2) NOT NULL,                      -- unit_price x tickets, calculated by the server
  status       ENUM('confirmed', 'cancelled') NOT NULL DEFAULT 'confirmed',
  booking_date DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  cancelled_at DATETIME(3)   NULL,
  created_at   DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at   DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  CONSTRAINT uq_bookings_ref UNIQUE (booking_ref),
  CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_bookings_event FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_bookings_tickets CHECK (tickets > 0),
  CONSTRAINT chk_bookings_prices CHECK (unit_price >= 0 AND total_price >= 0),
  CONSTRAINT chk_bookings_cancelled_at CHECK ((status = 'cancelled') = (cancelled_at IS NOT NULL)),
  INDEX idx_bookings_user_date (user_id, booking_date),
  INDEX idx_bookings_event_status (event_id, status)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
