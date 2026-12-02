#include <stdio.h>
#include <string.h>
#include <stdlib.h>
#include <time.h>

int main() {

    // ==============================
    // PLAYER INFORMATION
    // ==============================

    char code_name[50];

    printf("====================================\n");
    printf("           CODEBREAK\n");
    printf("====================================\n");

    printf("Enter your code name: ");
    scanf("%49s", code_name);

    printf("\nWelcome to the field, %s!\n", code_name);


    // ==============================
    // BOT MESSAGE DATABASE
    // ==============================

    char *messages[] = {
        "Attack at dawn",
        "Meet at base",
        "Mission starts now",
        "Move to the north",
        "Enemy approaching",
        "Hold your position",
        "Retreat immediately",
        "Secure the area",
        "Wait for orders",
        "Mission completed"
    };

    int total_messages = 10;


    // ==============================
    // RANDOM MESSAGE SELECTION
    // ==============================

    srand(time(NULL));

    int random_number = rand() % total_messages;

    char original_code[100];

    strcpy(original_code, messages[random_number]);


    // ==============================
    // ENCRYPTION
    // ==============================

    char encrypted_code[100];

    char *ptr1 = original_code;
    char *ptr2 = encrypted_code;

    while (*ptr1 != '\0') {

        if (*ptr1 >= 'A' && *ptr1 <= 'Y') {
            *ptr2 = *ptr1 + 1;
        }

        else if (*ptr1 == 'Z') {
            *ptr2 = 'A';
        }

        else if (*ptr1 >= 'a' && *ptr1 <= 'y') {
            *ptr2 = *ptr1 + 1;
        }

        else if (*ptr1 == 'z') {
            *ptr2 = 'a';
        }

        else {
            *ptr2 = *ptr1;
        }

        ptr1++;
        ptr2++;
    }

    *ptr2 = '\0';


    // ==============================
    // SHOW ENCRYPTED MESSAGE
    // ==============================

    printf("\n------------------------------------\n");
    printf("        ENCRYPTED MESSAGE\n");
    printf("------------------------------------\n");

    printf("%s\n", encrypted_code);


    // ==============================
    // PLAYER DECRYPTION
    // ==============================

    char decrypted_code[100];

    printf("\nEnter the decrypted message: ");

    getchar();

    fgets(decrypted_code, sizeof(decrypted_code), stdin);

    decrypted_code[strcspn(decrypted_code, "\n")] = '\0';


    // ==============================
    // CHECK ANSWER
    // ==============================

    if (strcmp(decrypted_code, original_code) == 0) {

        printf("\n====================================\n");
        printf("       DECRYPTION SUCCESSFUL!\n");
        printf("====================================\n");

        printf("The code is: %s\n", original_code);
        printf("+10 POINTS\n");

    }

    else {

        printf("\n====================================\n");
        printf("         DECRYPTION FAILED!\n");
        printf("====================================\n");

        printf("Correct message: %s\n", original_code);
        printf("Score: 0\n");
    }


    return 0;
}
