package validation;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Disabled;
import static org.junit.jupiter.api.Assertions.*;

class RetryTests {
    private static int recoveryAttempts = 0;
    private static int exhaustedAttempts = 0;
    @Test void recoveredPass() {
        assertTrue(++recoveryAttempts > 1, "deliberate initial failure");
    }
    @Test void exhaustedFailure() {
        assertTrue(++exhaustedAttempts > 3, "deliberate exhausted retries");
    }
    @Test void cleanPass() { assertTrue(true); }
    @Disabled("deliberately skipped")
    @Test void skipped() {}
}
