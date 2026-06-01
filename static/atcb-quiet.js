/**
 * Suppress add-to-calendar-button promotional console logs.
 * Load synchronously before atcb.min.js.
 */
(function () {
	var blocked = [
		"Add to Calendar Button script initialized",
		"add-to-calendar-button.com",
		"add-to-calendar-pro.com",
	];
	var log = console.log.bind(console);
	console.log = function () {
		var s = Array.prototype.join.call(arguments, " ");
		for (var i = 0; i < blocked.length; i++) {
			if (s.indexOf(blocked[i]) !== -1) return;
		}
		return log.apply(console, arguments);
	};
})();
