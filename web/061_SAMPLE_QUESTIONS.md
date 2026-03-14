# Use Cases for operations

The first questions will be around which MRI, Chiropractor Name, Facility, Location where EMC is being performed but have
not been doing business with us.

# Prompt "Please show me all chiro's or mri's that referred patients to us in the first 6 months of 2025 and based on volume of patients show me which ones have not done business at all in the past 6 months?"
- Dialog type: Table
  - Expected Result:
    - A result set from the "chiropractors" table
    - Related to the "patients" table via the "chiroid" field
    - Filtered by "dosa" field in the "patients" table for the first 6 months of 2025
    - Grouped by chiropractor and ordered by volume of patients
    - Exclude chiropractors who have referred patients in the last 6 months of 2025
- Dialog type: Summary
    - Expected Result: A printable list of chiropractors and the number of patients they referred in the first 6 months of 2025
- Dialog type: Chart
    - Expected Result: None (A message saying that the results are not appropriate for charting)

# Prompt "Please show me all chiro's or mri's that referred patients to us in the past 12 months chronologically by volume of patients"
- Dialog type: Table
  - Expected Result: 
    - A result set from the "chiropractors" table
    - Related to the "patients" table via the "chiroid" field
    - Filtered by "dosa" field in the "patients" table for the  past 12 months
    - Grouped by chiropractor and ordered by volume of patients
    - Exclude chiropractors who have not referred any patients in the past 12 months
- Dialog type: Summary
  - Expected Result: A printable list of chiropractors and the number of patients they referred in the past 12 months
- Dialog type: Chart
  - Expected Result:  None (A message saying that the results are not appropriate for charting)
 
# Prompt "What percent of no shows patients did we have over the past 12 months?"
- Dialog type: Table
  - Expected Result: 
    - A table containing a single row with a single number representing the percentage of no shows patients in the result set
    - The number should be rounded to the nearest whole number, formatted as a percentage
    - The result set should be filtered by the "dosa" field in the "patients" table for the past 12 months and the "ns" field=1
- Dialog type: Summary
  - Expected Result: The percentage of no shows patients as a printed message.
- Dialog type: Chart
  - Expected Result:  None (A message saying that the results are not appropriate for charting)
 
# Prompt "Of the patients we billed what's our average reimbursement for the first 6 months of 2025?"

- Dialog type: Table
  - Expected Result:
    - A table containing a single row with a single number representing the average reimbursement for the patients billed in the first 6 months of 2025
    - The number should be rounded to the nearest whole number, formatted as a currency value
    - The result set should be filtered by the "dosa" field in the "patients" table for the first 6 months of 2025 
    - and the "payment1_emc" field is > 0
    - and the is_billed_emc field is 1 or "yes"
- Dialog type: Summary
  - Expected Result: The average reimbursement for the patients billed in the first 6 months of 2025 as a printed message.
- Dialog type: Chart
  - Expected Result:  None (A message saying that the results are not appropriate for charting)

 
# Prompt "Of the patients we billed what's our average reimbursement for the last 6 months of 2025?"
- Expected Result:
    - A table containing a single row with a single number representing the average reimbursement for the patients billed in the last 6 months of 2025
    - The number should be rounded to the nearest whole number, formatted as a currency value
    - The result set should be filtered by the "dosa" field in the "patients" table for the last 6 months of 2025
    - and the "payment1_emc" field is > 0
    - and the is_billed_emc field is 1 or "yes"
- Dialog type: Summary
    - Expected Result: The average reimbursement for the patients billed in the last 6 months of 2025 as a printed message.
- Dialog type: Chart
    - Expected Result:  None (A message saying that the results are not appropriate for charting)


# Prompt "Please show me the top 10 chiro's or mri's that referred patients to us in the first 6 months of 2025 and based on volume of patients show me which ones have not done business at all in the past 6 months?"
- Dialog type: Table
    - Expected Result:
        - A result set from the "chiropractors" table
        - Related to the "patients" table via the "chiroid" field
        - Filtered by "dosa" field in the "patients" table for the first 6 months of 2025
        - Grouped by chiropractor and ordered by volume of patients
        - Exclude chiropractors who have referred patients in the last 6 months of 2025
        - Top 10 results
- Dialog type: Summary
    - Expected Result: A printable list of 10 chiropractors and the number of patients they referred in the first 6 months of 2025
- Dialog type: Chart
    - Expected Result: A histogram of the number of patients referred by each chiropractor in the first 6 months of 2025 with the chiropractor name as the x-axis and the number of patients as the y-axis.

# Prompt "What percent of no shows patients did we have over the past 12 months for each month?"
- Dialog type: Table
    - Expected Result:
        - A table containing a multiple row with a month and year, and a single number representing the percentage of no shows patients in the result set
        - The number should be rounded to the nearest whole number, formatted as a percentage
        - The result set should be filtered by the "dosa" field in the "patients" table for the past 12 months and the "ns" field=1
        - Grouped by month and year
- Dialog type: Summary
    - Expected Result: The table data as a printed message.
- Dialog type: Chart
    - Expected Result: A histogram of the number of no shows patients for each month in the past 12 months with the year as the x-axis and the percentage as the y-axis.

# Prompt "Of the patients we billed what's our average reimbursement by month for 2025?"
- Dialog type: Table
    - Expected Result:
        - A table containing a multiple row with a month and year, and a single number representing the average reimbursement for the patients billed in the first 6 months of 2025
        - The number should be rounded to the nearest whole number, formatted as a currency value
        - The result set should be filtered by the "dosa" field in the "patients" table for the first 6 months of 2025
        - Grouped by month and year
        - and the "payment1_emc" field is > 0
        - and the is_billed_emc field is 1 or "yes"
- Dialog type: Summary
    - Expected Result: The table data as a printed message.
- Dialog type: Chart
    - Expected Result: A histogram of the average reimbursement for each month in the first 6 months of 2025 with the year as the x-axis and the average reimbursement as the y-axis.


# Prompt "Show me a pie chart of the top 5 chiro's by volume of fully reimbursed patients in the past 12 months?"
- Dialog type: Summary
  - Expected Result:
    - A table containing the top 5 chiropractors by volume of fully reimbursed patients in the past 12 months
    - Related to the "patients" table via the "chiroid" field
    - Filtered by "dosa" field in the "patients" table for the past 12 months
    - and the "payment1_emc" field is > 0
    - and the is_billed_emc field is 1 or "yes"
    - and the "balance_emc" field is 0
    - Grouped by chiropractor and ordered by volume of patients
    - Exclude chiropractors who have not referred any patients in the past 12 months
- Dialog type: Summary
    - Expected Result: A printed message of the top 5 chiropractors by volume of fully reimbursed patients in the past 12 months.
- Dialog type: Chart
    - Expected Result: A pie chart of the top 5 chiropractors by volume of fully reimbursed patients in the past 12 months.


Follow up "Chat About This" questions should be answered by the chatbot in the context of the previous question and answer. For example, if the user asks "What percent of no shows patients did we have over the past 12 months for each month?" and then follows up with "Can you break that down by referring chiropractor?", the chatbot should understand that the user is asking for a breakdown of no shows patients by referring chiropractor for each month in the past 12 months.

Follow up "Chat About This" questions, or questions posed in the general "Chat" dialog, should be able to discern if the user is asking for a new response in the form of a Table, Chart or Summary.

For a new response in the form of a Table, Chart or Summary, the interface should be able to detect that the incoming message is a response requiring a new dialog of type Table or Chart and open a new dialog with the appropriate type.

