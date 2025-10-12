const rescueButton = document.getElementById("btnLogin");
const spinner = document.getElementById("loadingSpinner");
const overlay = document.getElementById("loadingOverlay");

//Toggle do carregamento
function showSpinner() {
  overlay.style.display = "flex";
  spinner.style.display = "block";
}

function hideSpinner() {
  overlay.style.display = "none";
  spinner.style.display = "none";
}
//------------------------------------------

//Login
rescueButton.addEventListener('click', async () => {
  const email = document.getElementById('emailInput').value;

  if (!email) {
    alert('Por favor coloque o email da conta que quer recuperar.');
    return;
  }

  try {
    showSpinner();
    const response = await fetch('https://ukx7vbuzz1.execute-api.sa-east-1.amazonaws.com/rescuePassword', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (data.message === 'Email sent') {
        console.log('Confirmation email sent');
        alert("Um email com sua senha foi enviado para você.");
        window.location.href = '/';
      } else {
        console.log('Error sending email:', data.error);
        alert("Acontenceu um erro ao enviar o email. Por favor tente mais tarde.");
      }

  } catch (error) {
    console.error('Erro ao fazer request de login:', error);
    alert('Um erro ocorreu. Por favor tente novamente');
  } finally {
    hideSpinner();
  }
});
