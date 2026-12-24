module.exports = function(eleventyConfig) {
  eleventyConfig.addPassthroughCopy({
    "assets": "./assets",
    "img": "./img",
    "fonts": "./fonts",
    "resume.pdf": "./resume.pdf"
  });

  eleventyConfig.addWatchTarget("assets/css");
  eleventyConfig.addWatchTarget("assets/js");
};
