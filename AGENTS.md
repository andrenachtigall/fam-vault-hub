# Project rules
- Keep calculator contribution defaults and bounds in the shared contribution module so all controls apply the same limits.
- Keep strategy dates in shared cycle builders and run new strategy states independently so comparison additions do not alter existing simulation behavior.
- Keep calculator milestone timing in a tested browser-safe helper matching end-of-month contributions and monthly compounding, so comparisons remain consistent with the projection beyond its selected horizon.