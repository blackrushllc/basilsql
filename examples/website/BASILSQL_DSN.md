To connect to an AWS RDS MySQL instance for the BasilSQL dashboard, you should set the `BASILSQL_DSN` environment variable using the following format:

### DSN String Format
```text
mysql://[username]:[password]@[rds-endpoint]:3306/slim?ssl-mode=REQUIRED
```

### Example
If your username is `admin`, your password is `my-secret-password`, and your RDS endpoint is `basilsql-db.c123abc456.us-east-1.rds.amazonaws.com`, the string would be:
```text
mysql://admin:my-secret-password@basilsql-db.c123abc456.us-east-1.rds.amazonaws.com:3306/slim?ssl-mode=REQUIRED
```

### Key Components:
*   **Protocol:** `mysql://`
*   **Credentials:** `username:password`
*   **Host:** Your AWS RDS endpoint (e.g., `xyz.rds.amazonaws.com`).
*   **Port:** `3306` (default for MySQL).
*   **Database:** `slim` (as requested).
*   **SSL Mode:** `?ssl-mode=REQUIRED` is recommended for AWS RDS to ensure the connection is encrypted. If you prefer to disable it (not recommended for production), you can use `?ssl-mode=DISABLED`.

### Additional Configuration (SSL/TLS)
If you are using `ssl-mode=REQUIRED`, you may also need to provide the path to the AWS RDS Root CA certificate by setting the `BASILSQL_RDS_CA_PATH` environment variable:
```bash
# Example environment variable setup
SET BASILSQL_DSN=mysql://admin:password@host:3306/slim?ssl-mode=REQUIRED
SET BASILSQL_RDS_CA_PATH=C:\path\to\global-bundle.pem
```

These values are consumed by the `BasilsqlDsn$()` and `BasilsqlRootCertPath$()` functions defined in `basilsql_config.basil`.