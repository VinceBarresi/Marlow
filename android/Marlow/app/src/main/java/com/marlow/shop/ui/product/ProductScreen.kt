package com.marlow.shop.ui.product

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.marlow.shop.LocalSession
import com.marlow.shop.api.ApiError
import com.marlow.shop.model.Product
import com.marlow.shop.model.ReviewList
import com.marlow.shop.util.Money
import com.marlow.shop.util.a11y
import kotlinx.coroutines.launch
import kotlin.math.max
import kotlin.math.roundToInt

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProductScreen(sku: String, onBack: () -> Unit) {
  val api = LocalSession.current.client
  val scope = rememberCoroutineScope()
  var product by remember { mutableStateOf<Product?>(null) }
  var quantity by remember { mutableFloatStateOf(1f) }
  var isLoading by remember { mutableStateOf(true) }
  var isAdding by remember { mutableStateOf(false) }
  var wishlisted by remember { mutableStateOf(false) }
  var message by remember { mutableStateOf<String?>(null) }
  var wishlistMessage by remember { mutableStateOf<String?>(null) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  var confirmRemove by remember { mutableStateOf(false) }
  var reviews by remember { mutableStateOf<ReviewList?>(null) }
  var reviewBody by remember { mutableStateOf("") }
  var alertMessage by remember { mutableStateOf<String?>(null) }

  LaunchedEffect(sku) {
    isLoading = true
    try {
      product = api.product(sku)
      reviews = runCatching { api.reviews(sku) }.getOrNull()
      wishlisted = runCatching { api.wishlist().items.any { it.sku == sku } }.getOrDefault(false)
      errorMessage = null
    } catch (e: ApiError) {
      errorMessage = e.message
      product = null
    } catch (e: Exception) {
      errorMessage = e.message
      product = null
    } finally {
      isLoading = false
    }
  }

  Column(Modifier.fillMaxSize()) {
    TopAppBar(
      title = { Text(sku) },
      navigationIcon = {
        IconButton(onClick = onBack) {
          Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
        }
      },
    )
    when {
      isLoading ->
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
          CircularProgressIndicator()
        }
      product != null -> {
        val p = product!!
        val maxQty = max(1, p.available)
        Column(
          Modifier
            .weight(1f)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
          verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
          p.absoluteImageUrl()?.let { url ->
            AsyncImage(
              model = url,
              contentDescription = p.name,
              contentScale = ContentScale.Fit,
              modifier = Modifier.fillMaxWidth().height(180.dp).a11y("product-image"),
            )
          }
          Text(p.name, style = MaterialTheme.typography.headlineSmall, modifier = Modifier.a11y("product-name"))
          Text(p.category, color = MaterialTheme.colorScheme.onSurfaceVariant)
          Text(p.description)
          Text(
            Money.format(p.priceCents),
            style = MaterialTheme.typography.titleMedium,
            modifier = Modifier.a11y("product-price"),
          )
          Text("${p.available} available")
          Text("Quantity: ${quantity.roundToInt()}", modifier = Modifier.a11y("product-qty"))
          Slider(
            value = quantity.coerceIn(1f, maxQty.toFloat()),
            onValueChange = { quantity = it },
            valueRange = 1f..maxQty.toFloat(),
            steps = max(0, maxQty - 2),
            modifier = Modifier.fillMaxWidth().a11y("product-qty"),
          )
          Button(
            onClick = {
              scope.launch {
                isAdding = true
                message = null
                errorMessage = null
                try {
                  api.setCartItem(sku, quantity.roundToInt())
                  message = "Added to cart."
                } catch (e: ApiError) {
                  errorMessage = e.message
                } catch (e: Exception) {
                  errorMessage = e.message
                } finally {
                  isAdding = false
                }
              }
            },
            enabled = !isAdding && p.available >= 1,
            modifier = Modifier.fillMaxWidth().a11y("product-add"),
          ) {
            if (isAdding) CircularProgressIndicator() else Text("Add to cart")
          }
          Button(
            onClick = {
              if (wishlisted) {
                confirmRemove = true
              } else {
                scope.launch {
                  wishlistMessage = null
                  try {
                    api.addWishlistItem(sku)
                    wishlisted = true
                    wishlistMessage = "Saved to wishlist."
                  } catch (e: ApiError) {
                    wishlistMessage = e.message
                  } catch (e: Exception) {
                    wishlistMessage = e.message
                  }
                }
              }
            },
            modifier =
            Modifier
              .fillMaxWidth()
              .a11y(if (wishlisted) "product-wishlist-remove" else "product-wishlist-add"),
          ) {
            Text(if (wishlisted) "Remove from wishlist" else "Save to wishlist")
          }
          wishlistMessage?.let {
            Text(it, color = MaterialTheme.colorScheme.primary, modifier = Modifier.a11y("product-wishlist-message"))
          }
          if (p.available < 1) {
            Button(
              onClick = {
                scope.launch {
                  try {
                    api.notifyInStock(sku)
                    alertMessage = "We'll notify you when it's back."
                  } catch (e: ApiError) {
                    errorMessage = e.message
                  }
                }
              },
              modifier = Modifier.fillMaxWidth().a11y("product-notify"),
            ) { Text("Notify me") }
            alertMessage?.let { Text(it) }
          }
          Text(
            reviews?.average?.let { String.format("%.1f average · %d reviews", it, reviews?.count ?: 0) }
              ?: "No reviews yet",
            modifier = Modifier.a11y("product-reviews"),
          )
          reviews?.reviews.orEmpty().forEach { review ->
            Text("${review.rating} / 5 · ${review.author}")
            Text(review.body)
          }
          OutlinedTextField(
            reviewBody,
            { reviewBody = it },
            label = { Text("Review") },
            modifier = Modifier.fillMaxWidth().a11y("product-review-body"),
          )
          Button(
            onClick = {
              scope.launch {
                try {
                  api.createReview(sku, 5, reviewBody)
                  reviewBody = ""
                  reviews = api.reviews(sku)
                } catch (e: ApiError) {
                  errorMessage = e.message
                }
              }
            },
            modifier = Modifier.a11y("product-review-submit"),
          ) { Text("Post review") }
          message?.let { Text(it, color = MaterialTheme.colorScheme.primary) }
          errorMessage?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        }
      }
      else -> Text(errorMessage ?: "Product not found", Modifier.padding(16.dp))
    }
  }

  if (confirmRemove) {
    AlertDialog(
      onDismissRequest = { confirmRemove = false },
      title = { Text("Remove from wishlist?") },
      text = { Text("Remove $sku from your wishlist?") },
      confirmButton = {
        TextButton(
          onClick = {
            confirmRemove = false
            scope.launch {
              wishlistMessage = null
              try {
                api.removeWishlistItem(sku)
                wishlisted = false
                wishlistMessage = "Removed from wishlist."
              } catch (e: ApiError) {
                wishlistMessage = e.message
              } catch (e: Exception) {
                wishlistMessage = e.message
              }
            }
          },
          modifier = Modifier.a11y("wishlist-confirm-remove"),
        ) { Text("Remove") }
      },
      dismissButton = {
        TextButton(
          onClick = { confirmRemove = false },
          modifier = Modifier.a11y("wishlist-confirm-cancel"),
        ) { Text("Cancel") }
      },
    )
  }
}
