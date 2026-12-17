"use strict";

//////////////////////////////////////////
// Add dynamic typing effect on home page
////////////////////////////////////////////

function typing_animation()  {

    // get the text elements and the text to display
    const first_part = document.querySelector("#first-line");
    const second_part = document.querySelector("#second-line");

    const first_text = "Find Your People";
    const second_text = "At MDX";

    // function to display the text dynamically
    function textTypingEffect(element, text, i = 0) {
        if (i < text.length) {
            element.textContent += text[i];
            setTimeout(() => textTypingEffect(element, text, i + 1), 100);
            
        } else if (element === first_part) {
            textTypingEffect(second_part, second_text);
        }
    }

    // start the typing
    textTypingEffect(first_part, first_text);
}

// run typing effect only on home page
if (document.getElementById("first-line")) {
    typing_animation();
}
