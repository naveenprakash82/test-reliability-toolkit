# Surefire retry reports

Generated on Dec 24, 2026 with Apache Maven 3.9.11, Amazon Corretto JDK 21.0.13.1, JUnit Jupiter 5.11.4 and Maven Surefire 3.5.6 and 3.5.4. All tests are controlled examples. Only system property values were redacted; suite counts and testcase markers remain native reporter output.

In `generator/` run:

```sh
mvn clean test
mvn clean test -Dsurefire.version=3.5.4
```

Both commands intentionally exit nonzero because the exhausted test fails. Copy the XML from `target/surefire-reports/TEST-validation.RetryTests.xml` after each run. The Maven console reports four tests: one recovered pass, one exhausted failure, one clean pass, and one skip. The 3.5.6 XML agrees; the 3.5.4 XML incorrectly declares only one test and zero skips while listing four testcases. The toolkit accepts 3.5.6 and rejects the inconsistent 3.5.4 counts rather than silently accepting unreliable totals. The original marker and count fields are unmodified.

The tests simulate recovery; they do not measure natural flakiness or real production behavior.
