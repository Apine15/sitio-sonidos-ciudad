document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('ticketPurchaseForm');
    const submitButton = document.getElementById('submitButton');
    const formDisabledMessage = document.getElementById('formDisabledMessage');
    const purchaseSummary = document.getElementById('purchaseSummary');
    const totalPriceSpan = document.getElementById('totalPrice');
    const cardTypeImage = document.getElementById('cardTypeImage');
    const summarySection = document.querySelector('.summary-section');

    const fields = {
        fullName: { input: document.getElementById('fullName'), error: document.getElementById('fullNameError'), regex: /^[a-zA-Z\s]{3,}$/ },
        email: { input: document.getElementById('email'), error: document.getElementById('emailError'), regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
        phoneNumber: { input: document.getElementById('phoneNumber'), error: document.getElementById('phoneNumberError'), regex: /^\d{10}$/ },
        dob: { input: document.getElementById('dob'), error: document.getElementById('dobError'), regex: /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/(19|20)\d{2}$/ },
        country: { input: document.getElementById('country'), error: document.getElementById('countryError') },
        eventSelect: { input: document.getElementById('eventSelect'), error: document.getElementById('eventSelectError') },
        ticketType: { input: document.getElementById('ticketType'), error: document.getElementById('ticketTypeError') },
        ticketQuantity: { input: document.getElementById('ticketQuantity'), error: document.getElementById('ticketQuantityError'), regex: /^[1-6]$/ },
        cardNumber: { input: document.getElementById('cardNumber'), error: document.getElementById('cardNumberError'), regex: /^(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13})$/ }, // Visa, MasterCard, Amex
        expirationDate: { input: document.getElementById('expirationDate'), error: document.getElementById('expirationDateError'), regex: /^(0[1-9]|1[0-2])\/\d{2}$/ },
        cvv: { input: document.getElementById('cvv'), error: document.getElementById('cvvError'), regex: /^\d{3,4}$/ },
        cardName: { input: document.getElementById('cardName'), error: document.getElementById('cardNameError'), regex: /^[a-zA-Z\s]+$/ }
    };

    let formValid = {}; // Objeto para rastrear la validez de cada campo

    // Datos simulados de API para eventos y países
    const musicalEvents = [
        {
            "evento": "Concierto de rock",
            "fecha": "2024-07-10",
            "lugar": "Estadio Madre de Ciudades",
            "ciudad": "Santiago del Estero",
            "horario": "21:00",
            "artista": "Los Redonditos de Ricota (tributo)",
            "genero": "Rock",
            "precio": 1500,
            "moneda": "ARS",
            "entradas_disponibles": 500
        },
        {
            "evento": "Festival de Música Electrónica",
            "fecha": "2024-07-15",
            "lugar": "Complejo Urbano",
            "ciudad": "Santiago del Estero",
            "horario": "18:00",
            "artista": "Varios DJs",
            "genero": "Electrónica",
            "precio": 2000,
            "moneda": "ARS",
            "entradas_disponibles": 1000
        },
        {
            "evento": "Noche de Jazz",
            "fecha": "2024-07-20",
            "lugar": "Bar Cultural La Ferretería",
            "ciudad": "Santiago del Estero",
            "horario": "22:00",
            "artista": "Trío de Jazz local",
            "genero": "Jazz",
            "precio": 800,
            "moneda": "ARS",
            "entradas_disponibles": 100
        }
    ];

    // Función para obtener países (simulada o de Gist)
    async function fetchCountries() {
        try {
            // Usando un proxy CORS para la URL de Gist, ya que podría bloquear solicitudes directas desde JS del lado del cliente
            const response = await fetch('https://api.allorigins.win/raw?url=https://gist.githubusercontent.com/eduardolat/b2a252d17b17363fab0974bb0634d259/raw/a0e1279ce85f1c9985223019808d4b248a318251/countries.json');
            if (!response.ok) {
                throw new Error(`Error HTTP! estado: ${response.status}`);
            }
            const countries = await response.json();
            populateCountries(countries);
        } catch (error) {
            console.error('Error al obtener países:', error);
            // Reserva: poblar con algunos países comunes si la obtención falla
            const fallbackCountries = [{ "name": "Argentina", "code": "AR" }, { "name": "Brasil", "code": "BR" }, { "name": "Chile", "code": "CL" }];
            populateCountries(fallbackCountries);
        }
    }

    function populateCountries(countries) {
        const countrySelect = fields.country.input;
        countries.forEach(country => {
            const option = document.createElement('option');
            option.value = country.name;
            option.textContent = country.name;
            countrySelect.appendChild(option);
        });
    }

    // Poblar el menú desplegable de eventos
    function populateEvents() {
        const eventSelect = fields.eventSelect.input;
        musicalEvents.forEach((event, index) => {
            const option = document.createElement('option');
            option.value = index; // Usar el índice para recuperar fácilmente los datos del evento
            option.textContent = event.evento;
            eventSelect.appendChild(option);
        });
    }

    // Inicializar todos los campos del formulario como inválidos
    function initializeFormValidity() {
        for (const fieldName in fields) {
            formValid[fieldName] = false;
        }
        updateSubmitButtonState();
    }

    // Funciones de validación
    function validateField(fieldName) {
        const field = fields[fieldName];
        const value = field.input.value.trim();
        let isValid = true;
        let errorMessage = '';

        if (field.input.hasAttribute('required') && value === '') {
            isValid = false;
            errorMessage = 'Este campo es obligatorio.';
        } else if (field.regex && !field.regex.test(value)) {
            isValid = false;
            switch (fieldName) {
                case 'fullName':
                    errorMessage = 'El nombre debe contener solo letras y espacios, con al menos 3 caracteres.';
                    break;
                case 'email':
                    errorMessage = 'El formato de correo electrónico no es válido.';
                    break;
                case 'phoneNumber':
                    errorMessage = 'El número de teléfono debe tener 10 dígitos numéricos.';
                    break;
                case 'dob':
                    errorMessage = 'El formato debe ser DD/MM/YYYY y debe ser mayor de 18 años.';
                    break;
                case 'ticketQuantity':
                    errorMessage = 'La cantidad debe ser entre 1 y 6.';
                    break;
                case 'cardNumber':
                    errorMessage = 'Número de tarjeta no válido. Debe ser Visa, MasterCard o American Express.';
                    break;
                case 'expirationDate':
                    errorMessage = 'Fecha de vencimiento no válida (MM/AA) o ya expirada.';
                    break;
                case 'cvv':
                    errorMessage = 'CVV inválido (3 o 4 dígitos).';
                    break;
                case 'cardName':
                    errorMessage = 'El nombre en la tarjeta debe contener solo letras y espacios.';
                    break;
                default:
                    errorMessage = 'Formato inválido.';
            }
        }

        // Validaciones específicas
        if (fieldName === 'dob' && isValid) {
            isValid = validateAge(value);
            if (!isValid) errorMessage = 'Debe tener al menos 18 años.';
        }

        if (fieldName === 'expirationDate' && isValid) {
            isValid = validateExpirationDate(value);
            if (!isValid) errorMessage = 'La tarjeta ha expirado o la fecha es inválida.';
        }

        if (fieldName === 'ticketQuantity' && isValid) {
            const quantity = parseInt(value, 10);
            if (isNaN(quantity) || quantity < 1 || quantity > 6) {
                isValid = false;
                errorMessage = 'La cantidad de entradas debe ser entre 1 y 6.';
            }
        }

        formValid[fieldName] = isValid;
        displayValidationFeedback(field.input, field.error, isValid, errorMessage);
        updateSubmitButtonState();
        updatePurchaseSummary();
    }

    function displayValidationFeedback(inputElement, errorElement, isValid, message) {
        if (isValid) {
            errorElement.textContent = '';
            inputElement.classList.remove('invalid');
            inputElement.classList.add('valid');
            // Opcionalmente, añadir un mensaje/icono de éxito
        } else {
            errorElement.textContent = message;
            inputElement.classList.remove('valid');
            inputElement.classList.add('invalid');
        }
    }

    function updateSubmitButtonState() {
        const allFieldsValid = Object.values(formValid).every(isValid => isValid === true);
        submitButton.disabled = !allFieldsValid;
        formDisabledMessage.style.display = allFieldsValid ? 'none' : 'block';
    }

    // Validación de edad (18 años o más)
    function validateAge(dobString) {
        const parts = dobString.split('/');
        const day = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1; // El mes está indexado en 0
        const year = parseInt(parts[2], 10);
        const dob = new Date(year, month, day);
        const today = new Date();
        let age = today.getFullYear() - dob.getFullYear();
        const m = today.getMonth() - dob.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
            age--;
        }
        return age >= 18;
    }

    // Validación de fecha de vencimiento (MM/AA, en el futuro)
    function validateExpirationDate(expDateString) {
        const parts = expDateString.split('/');
        const month = parseInt(parts[0], 10);
        const year = parseInt(parts[1], 10) + 2000; // Asumiendo que AA se refiere a 20AA

        if (month < 1 || month > 12) return false;

        const today = new Date();
        const currentYear = today.getFullYear();
        const currentMonth = today.getMonth() + 1; // getMonth está indexado en 0

        if (year < currentYear) return false;
        if (year === currentYear && month < currentMonth) return false;

        return true;
    }

    // Detección del tipo de tarjeta y visualización de la imagen (Punto Extra)
    function detectCardType(cardNumber) {
        // Visa
        if (/^4/.test(cardNumber)) {
            cardTypeImage.src = 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Visa_Inc._logo.svg/2560px-Visa_Inc._logo.svg.png'; // Imagen de marcador de posición, reemplazar con tus assets
            cardTypeImage.alt = 'Visa';
            cardTypeImage.style.display = 'inline-block';
            return;
        }
        // MasterCard
        if (/^5[1-5]/.test(cardNumber)) {
            cardTypeImage.src = 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/MasterCard_Logo.svg/2000px-MasterCard_Logo.svg.png'; // Imagen de marcador de posición
            cardTypeImage.alt = 'MasterCard';
            cardTypeImage.style.display = 'inline-block';
            return;
        }
        // American Express
        if (/^3[47]/.test(cardNumber)) {
            cardTypeImage.src = 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fa/American_Express_logo_%282018%29.svg/1200px-American_Express_logo_%282018%29.svg.png'; // Imagen de marcador de posición
            cardTypeImage.alt = 'American Express';
            cardTypeImage.style.display = 'inline-block';
            return;
        }
        cardTypeImage.style.display = 'none';
    }

    // Listener de eventos para campos dinámicos
    fields.eventSelect.input.addEventListener('change', (e) => {
        const selectedIndex = e.target.value;
        if (selectedIndex !== '') {
            const selectedEvent = musicalEvents[parseInt(selectedIndex)];
            document.getElementById('eventDate').value = selectedEvent.fecha;
            document.getElementById('eventLocation').value = `${selectedEvent.lugar}, ${selectedEvent.ciudad}`;
        } else {
            document.getElementById('eventDate').value = '';
            document.getElementById('eventLocation').value = '';
        }
        validateField('eventSelect'); // Revalidar selección de evento al cambiar
    });

    // Listeners de eventos para validación en tiempo real
    for (const fieldName in fields) {
        const field = fields[fieldName];
        // Omitir la validación para campos de solo lectura
        if (field.input.readOnly) continue;

        field.input.addEventListener('input', () => {
            validateField(fieldName);
            if (fieldName === 'cardNumber') {
                detectCardType(field.input.value);
            }
        });
        field.input.addEventListener('blur', () => validateField(fieldName)); // Validar también al perder el foco
    }

    // Actualizar resumen de compra (Punto Extra)
    function updatePurchaseSummary() {
        const selectedEventIndex = fields.eventSelect.input.value;
        const selectedTicketType = fields.ticketType.input.value;
        const ticketQuantity = parseInt(fields.ticketQuantity.input.value, 10);

        if (selectedEventIndex === '' || selectedTicketType === '' || isNaN(ticketQuantity) || ticketQuantity < 1) {
            summarySection.style.display = 'none';
            return;
        }

        summarySection.style.display = 'block';

        const event = musicalEvents[parseInt(selectedEventIndex)];
        let basePrice = event.precio;
        let ticketTypeName = selectedTicketType;

        // Ajustar precio según el tipo de entrada (ejemplo, define tus niveles de precios)
        switch (selectedTicketType) {
            case 'VIP':
                basePrice *= 1.5; // 50% extra para VIP
                break;
            case 'Palco':
                basePrice *= 2; // 100% extra para Palco
                break;
            case 'General':
            default:
                // Sin cambios para General
                break;
        }

        const calculatedTotalPrice = basePrice * ticketQuantity;

        purchaseSummary.innerHTML = `
            <p><strong>Evento:</strong> ${event.evento}</p>
            <p><strong>Fecha:</strong> ${event.fecha}</p>
            <p><strong>Lugar:</strong> ${event.lugar}</p>
            <p><strong>Artista:</strong> ${event.artista}</p>
            <p><strong>Tipo de Entrada:</strong> ${ticketTypeName}</p>
            <p><strong>Cantidad:</strong> ${ticketQuantity}</p>
            <p><strong>Precio por Entrada:</strong> ${basePrice.toFixed(2)} ${event.moneda}</p>
        `;
        totalPriceSpan.textContent = calculatedTotalPrice.toFixed(2);
    }

    // Añadir listeners de eventos para campos que afectan el resumen
    fields.eventSelect.input.addEventListener('change', updatePurchaseSummary);
    fields.ticketType.input.addEventListener('change', updatePurchaseSummary);
    fields.ticketQuantity.input.addEventListener('input', updatePurchaseSummary);

    // Configuración inicial
    fetchCountries();
    populateEvents();
    initializeFormValidity(); // Inicializar el estado de validez de todos los campos

    // Envío del formulario (marcador de posición)
    form.addEventListener('submit', (event) => {
        event.preventDefault(); // Prevenir el envío predeterminado del formulario

        // Revalidar todos los campos al intentar enviar para detectar errores omitidos por la validación en tiempo real
        for (const fieldName in fields) {
            validateField(fieldName);
        }

        const allFieldsValid = Object.values(formValid).every(isValid => isValid === true);

        if (allFieldsValid) {
            alert('¡Formulario enviado con éxito! (Esta es una simulación)');
            // Aquí normalmente enviarías los datos a un servidor
            // form.submit(); // Descomentar para enviar realmente el formulario
        } else {
            alert('Por favor, corrija los errores en el formulario.');
        }
    });
});