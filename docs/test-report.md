# Test report

Generated on 12 Dec 2026. Every suite also runs in GitHub Actions on each push
([latest run](https://github.com/rohitt2008/Event_booking/actions)).

| Suite | Command | Result |
| --- | --- | --- |
| Backend unit + API (in-memory repositories) | `cd backend && npm run test:coverage` | 127 passed, 0 failed |
| Backend integration (real MongoDB via mongodb-memory-server) | `cd backend && npm run test:integration` | 12 passed, 0 failed |
| Frontend components + pages | `cd frontend && npm run test:coverage` | 51 passed, 0 failed |
| **Total** | | **190 passed** |

Backend coverage excludes the start-up files (`server.js`, `config.js`, `db.js`) and the Mongo repositories,
because the Mongo repositories are exercised by the integration suite instead.

## Backend: unit and API tests

```
Test Suites: 8 passed, 8 total
Tests:       127 passed, 127 total
Snapshots:   0 total
Time:        1.921 s
Ran all test suites.
```

### Coverage

```
-------------------------|---------|----------|---------|---------|-------------------
File                     | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------------|---------|----------|---------|---------|-------------------
All files                |    96.2 |    85.16 |   95.57 |   96.43 |                   
 src                     |   97.77 |       60 |      90 |     100 |                   
  app.js                 |     100 |    88.88 |     100 |     100 | 22                
  container.js           |   93.33 |    33.33 |      50 |     100 | 18,21             
  errors.js              |     100 |        0 |     100 |     100 | 21-33             
 src/domain              |   97.36 |    88.37 |     100 |   97.14 |                   
  eventRules.js          |   97.36 |    88.37 |     100 |   97.14 | 42                
 src/middleware          |   86.36 |    78.57 |     100 |   86.36 |                   
  auth.js                |     100 |      100 |     100 |     100 |                   
  errorHandler.js        |      70 |       50 |     100 |      70 | 21-24             
 src/repositories/memory |   98.27 |    97.29 |   96.55 |   98.07 |                   
  bookingRepository.js   |   94.44 |      100 |   88.88 |   94.11 | 37                
  eventRepository.js     |     100 |    96.29 |     100 |     100 | 43                
  userRepository.js      |     100 |      100 |     100 |     100 |                   
 src/routes              |     100 |      100 |     100 |     100 |                   
  authRoutes.js          |     100 |      100 |     100 |     100 |                   
  bookingRoutes.js       |     100 |      100 |     100 |     100 |                   
  eventRoutes.js         |     100 |      100 |     100 |     100 |                   
 src/services            |   95.09 |       84 |   93.02 |   95.07 |                   
  authService.js         |     100 |    91.66 |     100 |     100 | 14,36             
  bookingService.js      |   92.59 |    90.32 |      90 |   91.66 | 6,32,48-49        
  eventService.js        |   95.31 |     82.5 |   90.47 |   94.33 | 13,20,71          
  passwordHasher.js      |     100 |        0 |     100 |     100 | 5                 
  tokenService.js        |    90.9 |    33.33 |     100 |     100 | 6-7               
-------------------------|---------|----------|---------|---------|-------------------
```

### Test list

```

```

## Backend: integration tests against MongoDB

Run in CI (`ubuntu-latest`, MongoDB 8 started by mongodb-memory-server).

```
PASS integration tests/integration/mongoRepositories.test.js
  Mongo repositories
    user repository contract
      ✓ creates a user with a string id and finds it by email and id
      ✓ returns null for unknown users, including malformed ids
    event repository contract
      ✓ creates an event and reads it back by id and by code
      ✓ returns null for unknown or malformed ids
      ✓ updates fields and deletes events
      ✓ finds events by criteria, soonest first
      ✓ increments seats and only decrements when enough remain
    booking repository contract
      ✓ creates bookings and lists a user's bookings newest first
      ✓ cancels a confirmed booking exactly once
    ✓ enforces unique event codes at the database level
    ✓ never oversells under concurrent decrements
  API against MongoDB
    ✓ registers, creates an event, books and cancels end to end

Test Suites: 1 passed, 1 total
Tests:       12 passed, 12 total
```

## Frontend

```
 Test Files  9 passed (9)
      Tests  51 passed (51)
```

### Coverage

```
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   85.11 |    82.09 |   79.38 |   86.21 |                   
 src               |       0 |        0 |       0 |       0 |                   
  App.jsx          |       0 |        0 |       0 |       0 | 11-30             
 src/components    |   84.61 |       78 |   89.13 |   83.76 |                   
  ...atsDialog.jsx |      75 |       75 |     100 |      75 | 14-15,22-23       
  ...ingDialog.jsx |   92.59 |     87.5 |   85.71 |      96 | 54                
  BookingStub.jsx  |     100 |    88.23 |     100 |     100 | 28,42             
  ...irmDialog.jsx |   77.77 |       80 |     100 |   77.77 | 15-16             
  EventFilters.jsx |      75 |       50 |   71.42 |      70 | 19-20,44          
  ...ormDialog.jsx |   80.76 |    61.11 |     100 |   77.27 | 10,32-33,49-50    
  Modal.jsx        |     100 |       60 |     100 |     100 | 12-22             
  NavBar.jsx       |       0 |        0 |       0 |       0 | 4-10              
 src/context       |      80 |    66.66 |      75 |   91.66 |                   
  AuthContext.jsx  |      80 |    66.66 |      75 |   91.66 | 11,30             
 src/lib           |   91.66 |    88.63 |   73.07 |   90.32 |                   
  api.js           |   84.21 |     86.2 |   61.11 |   82.35 | 23,52,57-58,60,64 
  categories.js    |     100 |       50 |     100 |     100 | 16                
 src/pages         |   88.03 |     91.3 |   79.54 |   90.29 |                   
  EventsPage.jsx   |   82.69 |     92.1 |   73.07 |   86.66 | ...-53,92,118,145 
  ...kingsPage.jsx |   88.88 |    85.71 |      80 |   91.66 | 21,89             
  RegisterPage.jsx |   90.47 |      100 |     100 |   89.47 | 29-30             
-------------------|---------|----------|---------|---------|-------------------
```

### Test list

```
 ✓ src/pages/EventsPage.test.jsx > EventsPage > lists upcoming events 123ms
 ✓ src/pages/EventsPage.test.jsx > EventsPage > searches with the chosen filters 121ms
 ✓ src/pages/EventsPage.test.jsx > EventsPage > says so when nothing matches 72ms
 ✓ src/pages/EventsPage.test.jsx > EventsPage > books tickets and updates the seats shown 55ms
 ✓ src/pages/EventsPage.test.jsx > EventsPage > shows the admin tools only to admins 13ms
 ✓ src/pages/EventsPage.test.jsx > EventsPage > lets an admin create an event 277ms
 ✓ src/pages/EventsPage.test.jsx > EventsPage > lets an admin add seats 53ms
 ✓ src/pages/EventsPage.test.jsx > EventsPage > asks before deleting an event 36ms
 ✓ src/pages/AuthPages.test.jsx > LoginPage > signs in, remembers the session and goes to the events page 205ms
 ✓ src/pages/AuthPages.test.jsx > LoginPage > shows the error from the server 111ms
 ✓ src/pages/AuthPages.test.jsx > RegisterPage > creates an account and signs the user in 166ms
 ✓ src/pages/AuthPages.test.jsx > RegisterPage > checks the password length before calling the server 113ms
 ✓ src/components/BookingDialog.test.jsx > BookingDialog > starts at one ticket and shows the total 74ms
 ✓ src/components/BookingDialog.test.jsx > BookingDialog > updates the total as the quantity changes 68ms
 ✓ src/components/BookingDialog.test.jsx > BookingDialog > does not go above the seats available or below one 52ms
 ✓ src/components/BookingDialog.test.jsx > BookingDialog > explains and blocks an out-of-range typed quantity 33ms
 ✓ src/components/BookingDialog.test.jsx > BookingDialog > confirms with the chosen number of tickets 30ms
 ✓ src/components/BookingDialog.test.jsx > BookingDialog > shows the server error when booking fails 19ms
 ✓ src/components/BookingDialog.test.jsx > BookingDialog > closes when Cancel is clicked 11ms
 ✓ src/components/EventTicket.test.jsx > EventTicket > shows the event details 85ms
 ✓ src/components/EventTicket.test.jsx > EventTicket > calls onBook with the event when Book is clicked 29ms
 ✓ src/components/EventTicket.test.jsx > EventTicket > disables booking and says so when sold out 5ms
 ✓ src/components/EventTicket.test.jsx > EventTicket > disables booking once the event has started 7ms
 ✓ src/components/EventTicket.test.jsx > EventTicket > uses singular wording for the last seat 4ms
 ✓ src/components/EventTicket.test.jsx > EventTicket > hides admin actions from regular users 4ms
 ✓ src/components/EventTicket.test.jsx > EventTicket > shows admin actions to admins 32ms
 ✓ src/pages/MyBookingsPage.test.jsx > MyBookingsPage > lists the user's bookings 90ms
 ✓ src/pages/MyBookingsPage.test.jsx > MyBookingsPage > invites the user to browse events when there are no bookings 12ms
 ✓ src/pages/MyBookingsPage.test.jsx > MyBookingsPage > cancels a booking after confirmation and refreshes the list 54ms
 ✓ src/components/BookingStub.test.jsx > BookingStub > shows the booking summary 77ms
 ✓ src/components/BookingStub.test.jsx > BookingStub > offers Cancel when the booking can still be cancelled 29ms
 ✓ src/components/BookingStub.test.jsx > BookingStub > hides Cancel for cancelled bookings and marks them 4ms
 ✓ src/components/BookingStub.test.jsx > BookingStub > hides Cancel once the event has started 3ms
 ✓ src/lib/events.test.js > bookingAvailability > is bookable when the event is in the future and has seats 2ms
 ✓ src/lib/events.test.js > bookingAvailability > is not bookable when sold out 0ms
 ✓ src/lib/events.test.js > bookingAvailability > is not bookable once the event has started 0ms
 ✓ src/lib/events.test.js > bookingAvailability > reports "already started" before "sold out" 0ms
 ✓ src/lib/events.test.js > formatPrice > formats rupees without decimals for whole amounts 12ms
 ✓ src/lib/events.test.js > formatPrice > keeps paise when present 0ms
 ✓ src/lib/events.test.js > formatPrice > shows free events as Free 0ms
 ✓ src/lib/events.test.js > formatEventDate > returns day, month, weekday and time parts in the given time zone 5ms
 ✓ src/lib/events.test.js > toDateTimeLocal > formats a date for a datetime-local input in local time 0ms
 ✓ src/lib/api.test.js > api client > sends the bearer token and JSON body 4ms
 ✓ src/lib/api.test.js > api client > omits the Authorization header when signed out 1ms
 ✓ src/lib/api.test.js > api client > builds the search query string from non-empty filters only 0ms
 ✓ src/lib/api.test.js > api client > throws an ApiError carrying the server message and status 1ms
 ✓ src/lib/api.test.js > api client > reports a network failure in plain words 1ms
 ✓ src/lib/api.test.js > api client > handles empty 204 responses 1ms
 ✓ src/lib/api.test.js > api client > signals an expired session on 401 for authenticated requests 1ms
 ✓ src/lib/filters.test.js > toSearchParams > expands calendar dates to cover the whole local day 1ms
 ✓ src/lib/filters.test.js > toSearchParams > leaves empty dates out 1ms
```
