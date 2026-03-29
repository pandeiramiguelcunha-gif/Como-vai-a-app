import { useState, useEffect } from "react";
import { API } from "@/App";
import axios from "axios";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Star, Loader2 } from "lucide-react";

const RatingModal = ({ isOpen, onClose, trip, onRated }) => {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setRating(0);
      setHoveredRating(0);
      setComment("");
    }
  }, [isOpen]);

  const handleSubmit = async () => {
    if (rating === 0) {
      toast.error("Selecione uma avaliação");
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/trips/${trip.trip_id}/rate`, {
        rating,
        comment: comment || null
      }, { withCredentials: true });
      
      toast.success("Obrigado pela sua avaliação!");
      if (onRated) onRated();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao enviar avaliação");
    } finally {
      setLoading(false);
    }
  };

  const OPERATOR_NAMES = {
    yango: "Yango",
    heetch: "Heetch",
    tleva: "T'leva",
    ugo: "UGO",
    pmc_frota: "PMC Frota"
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-['Cabinet_Grotesk'] text-xl text-center">
            Como foi a viagem?
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 pt-2">
          {/* Trip Info */}
          <div className="text-center">
            <p className="text-sm text-[#475569]">
              {trip?.destination_address}
            </p>
            <p className="text-xs text-[#94A3B8]">
              via {OPERATOR_NAMES[trip?.operator] || trip?.operator}
            </p>
          </div>

          {/* Star Rating */}
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
                className="p-1 transition-transform hover:scale-110"
                data-testid={`star-${star}`}
              >
                <Star
                  className={`w-10 h-10 transition-colors ${
                    star <= (hoveredRating || rating)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-[#E2E8F0]"
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Rating Text */}
          <p className="text-center text-sm text-[#475569]">
            {rating === 0 && "Toque nas estrelas para avaliar"}
            {rating === 1 && "Muito má"}
            {rating === 2 && "Má"}
            {rating === 3 && "Razoável"}
            {rating === 4 && "Boa"}
            {rating === 5 && "Excelente!"}
          </p>

          {/* Comment */}
          <div>
            <Textarea
              placeholder="Comentário opcional..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="resize-none h-20 bg-white"
              data-testid="rating-comment"
            />
          </div>

          {/* Submit Button */}
          <Button
            onClick={handleSubmit}
            disabled={loading || rating === 0}
            className="w-full h-11 bg-[#2563EB] hover:bg-[#1d4ed8]"
            data-testid="submit-rating-btn"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              "Enviar Avaliação"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RatingModal;
