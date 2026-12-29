## ADDED Requirements

### Requirement: One entry takes at most 10.000
An entry (`Ghi`) in a total or progress challenge SHALL be at most 10.000; 10.000 SHALL be allowed and the limit SHALL apply per entry, not per day. Above 10.000 the form SHALL disable `Ghi` and show `Mỗi lần ghi tối đa 10.000 rep.` The database SHALL refuse it with that text in the app, after its cancelled, joined and running checks, saving nothing and posting no ranking event. Check-ins and saved entries SHALL NOT change.

#### Scenario: Form refuses an entry above 10.000
- **GIVEN** Becky has joined the running "… – 7.000 Push-up"
- **WHEN** she types 10001 in `Số hôm nay`
- **THEN** `Ghi` cannot be tapped and `Mỗi lần ghi tối đa 10.000 rep.` is shown

#### Scenario: An entry of exactly 10.000 is saved
- **GIVEN** Becky has joined a running total challenge
- **WHEN** she logs 10000
- **THEN** the entry is saved and her total grows by 10.000

#### Scenario: Database refuses an entry above 10.000
- **GIVEN** Leo has joined the running progress challenge "Treo xà lâu hơn"
- **WHEN** an entry of 10001 by Leo is sent to the database
- **THEN** the request is refused with `Mỗi lần ghi tối đa 10.000 rep.`, nothing is saved and no ranking event is posted

#### Scenario: Several entries on one day still add up
- **GIVEN** Becky logged 10000 today in a running total challenge
- **WHEN** she logs 10000 again the same day
- **THEN** her total for today is 20.000

#### Scenario: Earlier checks keep their message
- **GIVEN** Becky has not joined a running total challenge
- **WHEN** an entry of 20000 by Becky is sent to the database
- **THEN** the request is refused with the database message `join the challenge first`, not the 10.000 limit
