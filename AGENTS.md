# Project rules
- Keep calculator contribution defaults and bounds in the shared contribution module so all controls apply the same limits.
- Keep strategy dates in shared cycle builders and run new strategy states independently so comparison additions do not alter existing simulation behavior.
- Keep calculator milestone timing and contribution-stop scheduling in tested browser-safe helpers matching end-of-month contributions and monthly compounding; use the shared projection for all scenarios so stopping contributions stays consistent beyond the selected horizon.