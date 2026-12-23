module.exports = function(eleventyConfig) {
  eleventyConfig.addPassthroughCopy({
    "assets": "./assets",
    "img": "./img",
    "fonts": "./fonts"
  });

  eleventyConfig.addWatchTarget("assets/css");
  eleventyConfig.addWatchTarget("assets/js");
};
