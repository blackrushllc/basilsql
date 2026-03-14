# BasilSQL Schema Quick Reference

## Tables

### users
- This is a Laravel users table used for authentication.
- Users are employees, chiropractors, attorneys, or other staff.
- Patients are NOT users and users are NOT patients.
- Employees: `is_staff` = 1
- Chiropractors: `is_chiro` = 1
- Attorneys: `is_atty` = 1
- Active users: `status` = 1
- **PK**: `id`
- **Critical Fields**: `id`, `organisation`, `app_id`, `multi_app`, `reseller_id`, `name`, `username`, `email`, `phone`, `sms`, `created_at`, `status`, `is_atty`, `is_chiro`, `is_ortho`, `is_staff`, `is_admin`, `is_statefarmable`
- **Relationships**: Links to patients via fields like `user_id`, `owner_id`, `atty_id`, `chiro_id`, `ortho_id`.
- When not otherwise specified, always return: `id`, `organisation`, `name`, `username`, `email`, `phone`, `sms`, `created_at`, `status`

### patients (soft delete: deleted_at)
- **PK**: `id`
- **Relationships**:
  - `pip_atty` -> `attorney_masters.id`
  - `chiroid` -> `chiropractors.id`
  - `homevisit_providerid` -> `providers.id`
- **Critical Fields**: `id`, `reseller_id`, `app_id`, `insurance`, `name`, `dob`, `created_at`, `updated_at`, `first_name`, `last_name`, `address`, `zip`, `referring_chiro`, `facility_name`, `emc_location`, `atty_name`, `date_injury`, `auto_insurance_co`, `claim_no`, `policy_no`, `last4ssn`, `last4dl`, `date_requested`, `time_requested`, `dosa`, `deleted_at`, `is_homevisit`, `homevisit_providerid`, `home_visit`, `office_visit`, `home_visit_link`
- When not otherwise specified, always return: `id`, `name`, `dob`, `referring_chiro`, `facility_name`, `date_injury`, `auto_insurance_co`, `date_requested`, `time_requested`, `dosa`, `is_homevisit`, `home_visit_link`

### chiropractors
- **PK**: `id`
- **Relationships**: `chiropractorid` relates to the `id` field of the parent chiropractor in the same table or to self if is parent.
- **Critical Fields**: `id`, `reseller_id`, `app_id`, `reseller_request`, `days`, `created_at`, `updated_at`, `location`, `facility_name`, `first_name`, `last_name`, `address`, `city`, `state`, `phone`, `fax`, `email`, `ecw_username`, `emcs_mo`, `how_hear`, `status`, `chiropractorid`, `home_visit`
- When not otherwise specified, always return: `id`, `location`, `first_name`, `last_name`, `city`, `email`, `ecw_username`
- The chiropractor's username in the `users` table should be the same as `ecw_username` in the `chiropractors` table.

### attorney_masters (soft delete: deleted_at)
- **PK**: `id`
- **Notes**: Multiple contact points (primary attorney, co-counsel, paralegals).
- **Critical Fields**: `id`, `status`, `notes`, `primaryLawFirm`, `primaryAddress`, `primaryCityStateZip`, `primaryLawFname`, `primaryLawLname`, `primaryLawTelephone`, `primaryLawEmail`, `lastActivityDate`, `daysSinceLastActivity`, `ecw_username`
- When not otherwise specified, always return: `id`, `status`, `primaryLawFirm`, `primaryLawFname`, `primaryLawLname`, `primaryLawTelephone`, `primaryLawEmail`

## Allowed query patterns
- Always specify explicit column list (no SELECT *).
- Use JOINs with ON.
- For “counts” use COUNT(*).
- For date ranges use CURDATE(), DATE_SUB, DATEDIFF, etc.
- Always include `deleted_at IS NULL` where applicable (patients, attorney_masters).






